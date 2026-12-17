//@ts-check
/// <reference path="./U3dPolygonLoftGeometry.types.js" />
import * as THREE from 'three';
import {INTERNAL} from '@union3d/geometry/U3dOutline.internal';
import {INTERNAL as LOFT_INTERNAL} from '@union3d/geometry/U3dPolygonLoftGeometry.internal';
import {defined} from '@util/defined';
import {subExtends} from '@union3d/util/subExtends';
import {defaultValue} from '@util/defaultValue';
import {U3dGeometry} from '@union3d/geometry/U3dGeometry';
import {UMesh} from '@union3d/core/mesh/UMesh';
import {UBufferGeometry} from "@union3d/core/geometry/UBufferGeometry";
import {UMathEngine} from '@union3d/math/UMathEngine';
import {UDEF} from "@union3d/core/UDEF";
import {__GError__, __GWarn__} from "@U3dMessage";
import {assertRange, assertNonNegative, assertPositive, assertBoolean, assertVector3Array} from '@union3d/geometry/validateSetParam.js';

const TEMP_BRIDGE_AB = new THREE.Vector3();
const TEMP_BRIDGE_AC = new THREE.Vector3();
const TEMP_BRIDGE_NORMAL = new THREE.Vector3();
const TEMP_BRIDGE_EDGE = new THREE.Vector3();
const TEMP_BRIDGE_OUTWARD = new THREE.Vector3();

/**
 * ~extends import('@U3dGeometry').U3dGeometry <br>
 *
 * 바닥면 다각형과 윗면 다각형을 옆면으로 연결한 3D 로프트(loft) 도형입니다. <br>
 * 로프트는 위아래에 서로 다른 단면을 배치하고 그 사이를 면으로 채워 입체를 구성하는 방식이며, 건물 매스나 상부가 좁아지는 구조물 표현에 사용합니다. <br>
 *
 * 바닥면 좌표는 생성 옵션 `vertices` 또는 `setVertex`로 지정하며 월드 좌표(EPSG:3857)를 사용합니다. <br>
 * 좌표가 3개 미만이면 형상을 생성하지 않습니다. <br>
 * 윗면은 `topVertices`로 지정합니다. <br>
 * 지정하지 않으면 바닥면을 정점 평균 중심 기준으로 `topScale`만큼 확대·축소하고 `height`만큼 올린 형태를 윗면으로 사용합니다. <br>
 * 외곽선은 기본으로 표시하며, 윗면·아랫면 테두리와 실제 측면 모서리를 표시합니다. <br>
 * 같은 평면의 내부 삼각분할선은 표시하지 않으며, 측면이 실제로 꺾인 모서리는 유지합니다. <br>
 * 윗면·아랫면 내부에서는 실제 높이 변화로 꺾인 모서리를 유지합니다. <br>
 *
 * @group geometry
 *
 * @extends {U3dGeometry}
 */
class U3dPolygonLoftGeometry extends U3dGeometry{
    /** @type {number} */ #height;
    /** @type {number} */ #topScale;
    /** @type {Array<WorldPositionVector3> | undefined} */ #topVertices;
    /** @type {Array<WorldPositionVector3>} */ #bottomSlice = [];
    /** @type {Array<WorldPositionVector3>} */ #topSlice = [];
    /**
     * @type {number}
     *
     * @ignore
     */
    #googleScale = 1;

    /** @type {boolean} */ _disposed = false;

    /**
     * @type {UGeometryOutlineMesh | undefined}
     *
     * @ignore
     */
    _outline;

    /**
     * 로프트 도형을 생성합니다. <br>
     * 생성 옵션 `vertices`가 있으면 생성 시 형상과 외곽선을 생성합니다. <br>
     * 좌표가 없으면 빈 도형으로 생성되며, `setVertex`로 바닥면 좌표를 지정해야 화면에 표시됩니다. <br>
     *
     * @param {U3dPolygonLoftGeometryCO} [opt={}] 바닥면·윗면 좌표, 높이, 윗면 크기 배율, 색상·투명도·외곽선을 지정하는 생성 옵션 <br>
     */
    constructor(opt = {}) {
        opt = U3dGeometry._normalizeOutlineOptions(opt);
        opt = {...opt, outline: opt.outline ?? true};
        super(opt, false);
        /** @type {{subSuper: (proto: Function, ...args: Array<*>) => void}} */(/** @type {*} */(this)).subSuper(UMesh);
        this._classtype = 'U3dPolygonLoftGeometry';
        this.color = defaultValue(opt.color, 0xff0000);
        this.#height = defaultValue(opt.height, 100);
        this.opacity = defaultValue(opt.opacity, 0.7);
        this.#topScale = defaultValue(opt.topScale, 1);
        this.#topVertices = Array.isArray(opt.topVertices) ? opt.topVertices.slice() : undefined;
        // this.#lineColor = defaultValue(opt.lineColor, '#000000');
        this.#init();
    }

    /**
     * 바닥면에서 윗면까지의 높이를 반환합니다. <br>
     * `topVertices`를 지정한 경우 형상 생성에는 사용되지 않습니다. <br>
     *
     * @returns {number} 높이 (미터) <br>
     */
    get height() {
        return this.#height;
    }

    /**
     * 바닥면 대비 윗면의 크기 배율을 반환합니다. <br>
     * 1이면 윗면과 바닥면의 크기가 같고, 1보다 작으면 윗면이 바닥면보다 작습니다. <br>
     * `topVertices`를 지정한 경우 형상 생성에는 사용되지 않습니다. <br>
     *
     * @returns {number} 윗면 크기 배율 (윗면 길이 / 바닥면 길이) <br>
     */
    get topScale() {
        return this.#topScale;
    }

    /**
     * 외곽선 표시 여부를 변경합니다. <br>
     * 인자 없는 예전 생성 호출은 경고 후 `setOutline(true)`로 호환 처리합니다. <br>
     * @override
     * @param {boolean} [outline] 외곽선 표시 여부. 새 코드에서는 반드시 지정합니다 <br>
     */
    setOutline(outline) {
        if (outline === undefined) {
            __GWarn__(this, '인자 없는 setOutline()은 setOutline(true)로 변경하세요.');
            outline = true;
        }
        super.setOutline(outline);
    }

    /**
     * `dispose` 호출로 자원 해제가 완료되었는지 여부를 반환합니다. <br>
     *
     * @returns {boolean} 자원 해제가 완료되었으면 `true` <br>
     */
    get isDisposed() {
        return this._disposed;
    }

    /**
     * 형상 생성 시 계산한 바닥면 정점 목록을 반환합니다. <br>
     * 입력 좌표에서 첫 점과 같은 마지막 점을 제거하고 시계 방향으로 정렬한 결과이므로, 입력한 `vertices`와 순서가 다를 수 있습니다. <br>
     * 바닥면 좌표가 3개 미만이어서 형상을 생성하지 않았으면 빈 배열을 반환합니다. <br>
     *
     * @returns {Array<WorldPositionVector3>} 바닥면 정점 목록 (월드 좌표, EPSG:3857). 호출할 때마다 배열과 벡터를 복사해 반환 <br>
     */
    getBottomSlice() {
        return this.#bottomSlice.map((point) => point.clone());
    }

    /**
     * 형상 생성 시 계산한 윗면 정점 목록을 반환합니다. <br>
     * `topVertices`를 지정한 경우 해당 좌표를 시계 방향으로 정렬합니다. <br>
     * 바닥면과 정점 수 및 순환 순서의 XY가 모두 같으면 같은 XY 정점끼리 맞추고, 그 외에는 옆면 삼각형 면적의 합이 최소가 되도록 시작 정점을 맞춥니다. <br>
     * 지정하지 않은 경우 바닥면을 `topScale`만큼 확대·축소하고 `height`만큼 올린 결과입니다. <br>
     * 형상을 생성하지 않았으면 빈 배열을 반환합니다. <br>
     *
     * @returns {Array<WorldPositionVector3>} 윗면 정점 목록 (월드 좌표(EPSG:3857)). 호출할 때마다 배열과 벡터를 복사해 반환 <br>
     */
    getTopSlice() {
        return this.#topSlice.map((point) => point.clone());
    }

    /**
     * Loft 폴리곤 초기화 함수 <br>
     *
     * @ignore
     */
    #init() {
        this.material = new THREE.MeshBasicMaterial({
            color: this.color,
            opacity: this.opacity,
            side: THREE.FrontSide,
            polygonOffset: true,
            polygonOffsetFactor: 4,   // 필요시 값 조절 (2~4까지 올려도 됨)
            polygonOffsetUnits: 1
        });

        this.material.transparent = this.opacity < 1;
        if (this.wireframe) this.material.wireframe = true;

        if (defined(this._vertices)) {
            this.setVertex(this._vertices);
        }
    }

    /**
     * 현재 바닥면 좌표와 높이·윗면 설정으로 형상을 다시 생성합니다. <br>
     * `setVertex`와 `setParam`이 내부에서 호출하므로 일반적으로 직접 호출할 필요가 없습니다. <br>
     * 바닥면 좌표나 `topVertices`가 3개 미만이면 형상을 비우고 외곽선을 제거하며, `topVertices`가 부족한 경우 오류 메시지를 출력합니다. <br>
     *
     * @override
     */
    updateVertex() {
        const self = /** @type {import('three').Object3D} */(/** @type {*} */(this));

        if (!defined(this._vertices) || this._vertices.length === 0) {
            if (this.geometry) this.geometry.dispose();
            this.geometry = new UBufferGeometry().setName(this._classtype);
            this.#bottomSlice = [];
            this.#topSlice = [];
            this.clearOutline();
            return;
        }

        const polygon = normalizePolygon(this._vertices);
        if (polygon.length < 3) {
            if (this.geometry) this.geometry.dispose();
            this.geometry = new UBufferGeometry().setName(this._classtype);
            this.#bottomSlice = [];
            this.#topSlice = [];
            this.clearOutline();
            return;
        }

        const topPolygon = defined(this.#topVertices) ? normalizePolygon(this.#topVertices) : undefined;
        if (defined(topPolygon) && topPolygon.length < 3) {
            __GError__(this, `topVertices must contain at least 3 points. input length: ${topPolygon.length}`, '5247321');
            if (this.geometry) this.geometry.dispose();
            this.geometry = new UBufferGeometry().setName(this._classtype);
            this.#bottomSlice = [];
            this.#topSlice = [];
            this.clearOutline();
            return;
        }

        this.#googleScale = 1 / UMathEngine.getRealScaleAtGoogle(polygon[0]);
        const slices = buildPolygonLoftSlices(
            polygon,
            this.#height * this.#googleScale,
            this.#topScale,
            topPolygon
        );
        this.#bottomSlice = slices.bottomPoints.map((point) => point.clone());
        this.#topSlice = slices.topPoints.map((point) => point.clone());
        const center = new THREE.Box3().setFromPoints([...slices.bottomPoints, ...slices.topPoints]).getCenter(new THREE.Vector3());
        const geometry = buildPolygonLoftGeometry(slices, center);

        if (defined(this.geometry)) {
            this.geometry.dispose();
        }

        this.geometry = geometry;
        self.position.copy(center);
        self.position.z = self.position.z + 0.1;

        this._outlineController._update(undefined, 1);
    }

    /**
     * 도형 공통 속성과 로프트 고유 속성을 일괄 변경합니다. <br>
     * 높이·윗면 배율·윗면 좌표가 바뀔 때 형상을 다시 만들며, 스타일만 변경하면 기존 형상과 외곽선을 유지합니다. <br>
     * 인자 없는 호출이나 빈 옵션은 형상을 다시 만듭니다. <br>
     * 지정하지 않은 항목은 현재 값을 유지하며, 허용 범위를 벗어난 항목은 변경 전에 오류를 발생시킵니다. <br>
     * 허용 범위는 `opacity` 0 이상 1 이하, `height` 0 이상, `topScale` 0 초과의 유한한 숫자이며, `topVertices`는 유한한 좌표를 가진 Vector3가 3개 이상인 배열, `outline`은 boolean입니다. <br>
     * 지정한 `topVertices`는 `undefined`나 `null`로 해제되지 않습니다. <br>
     *
     * @override
     *
     * @param {U3dPolygonLoftGeometryCO} param 변경할 속성. 도형 공통 속성과 `height`·`topScale`·`topVertices`·`outline` <br>
     */
    setParam(param) {
        const rebuild = !param || Object.keys(param).length === 0;
        param = U3dGeometry._normalizeOutlineOptions(param || {});
        assertRange('opacity', param.opacity, 0, 1);
        assertNonNegative('height', param.height);
        assertPositive('topScale', param.topScale);
        assertVector3Array('topVertices', param.topVertices);
        assertBoolean('outline', param.outline);
        const topVertices = this.#topVertices;
        const geometryChanged = (defined(param.height) && param.height !== this.#height)
            || (defined(param.topScale) && param.topScale !== this.#topScale)
            || (defined(param.topVertices) && (!topVertices || param.topVertices.length !== topVertices.length
                || param.topVertices.some((point, index) => !point.equals(topVertices[index]))));
        super.setParam(param);
        if (defined(param.height)) this.#height = param.height;
        if (defined(param.topScale)) this.#topScale = param.topScale;
        if (defined(param.topVertices)) this.#topVertices = param.topVertices.slice();
        if (rebuild || geometryChanged) this.updateVertex();
    }

    /**
     * 바닥면에서 윗면까지의 높이를 변경하고 형상을 다시 생성합니다. <br>
     * `setParam({height})`와 동일합니다. <br>
     *
     * @param {number} height 바닥면에서 윗면까지의 높이 (미터, 0 이상). `topVertices`를 지정한 경우 형상 생성에 사용되지 않음 <br>
     */
    setHeight(height) {
        this.setParam({height});
    }

    /**
     * 바닥면 대비 윗면의 크기 배율을 변경하고 형상을 다시 생성합니다. <br>
     * `setParam({topScale})`와 동일합니다. <br>
     *
     * @param {number} topScale 윗면 크기 배율 (0 초과). 1이면 바닥면과 같은 크기, 0.5이면 가로·세로 절반. `topVertices`를 지정한 경우 형상 생성에 사용되지 않음 <br>
     */
    setTopScale(topScale) {
        this.setParam({topScale});
    }

    /**
     * 윗면 좌표를 지정하고 형상을 다시 생성합니다. <br>
     * `setParam({topVertices})`와 동일합니다. <br>
     * 지정 후에는 `height`와 `topScale` 대신 지정한 좌표의 위치와 높이(z)로 윗면을 구성합니다. <br>
     * 배열은 복사해 보관하지만 배열 요소인 좌표 객체는 복사하지 않으므로, 전달한 벡터를 수정하면 다음 형상 갱신에 반영됩니다. <br>
     *
     * @param {Array<WorldPositionVector3>} vertex 윗면 정점 목록 (월드 좌표, EPSG:3857). 3개 이상 필요하며 바닥면과 정점 수가 달라도 됨 <br>
     */
    setTopVertex(vertex) {
        this.setParam({topVertices : vertex});
    }

    /**
     * `topVertices`로 지정한 윗면 좌표를 반환합니다. <br>
     * 형상 생성에 사용한 윗면 정점은 `getTopSlice`로 조회합니다. <br>
     *
     * @returns {Array<WorldPositionVector3> | undefined} 지정한 윗면 정점 목록 (월드 좌표, EPSG:3857)의 복사본. 지정하지 않았으면 `undefined` <br>
     */
    getTopVertex() {
        return this.#topVertices?.map((point) => point.clone());
    }

    /**
     * 현재 도형 공통 속성과 로프트 고유 속성을 반환합니다. <br>
     * 반환값을 `setParam`에 전달하면 같은 설정을 다른 로프트 도형에 적용할 수 있습니다. <br>
     *
     * @override
     *
     * @returns {U3dPolygonLoftGeometryParam} 현재 속성. 호출할 때마다 새 객체를 반환하며 `topVertices`도 복사본 <br>
     */
    getParam() {
        return {
            ...super.getParam(),
            height: this.#height,
            topScale: this.#topScale,
            topVertices: this.getTopVertex(),
            outline: this.outline
        };
    }

    /**
     * 바닥면 좌표로 계산한 면적을 반환합니다. <br>
     * 바닥면 좌표가 3개 미만이면 0을 반환합니다. <br>
     *
     * @returns {number} 바닥면 면적 (0 이상) <br>
     */
    getBottomArea() {
        if (!defined(this._vertices) || this._vertices.length < 3) return 0;
        const polygon = normalizePolygon(this._vertices);
        if (polygon.length < 3) return 0;
        return getPolygonArea(polygon) * this.#googleScale * this.#googleScale;
    }

    /**
     * 윗면 면적을 반환합니다. <br>
     * `topVertices`를 지정한 경우 해당 좌표로 계산하며 좌표가 3개 미만이면 0을 반환합니다. <br>
     * 지정하지 않은 경우 `getBottomArea` 값에 `topScale`의 제곱을 곱해 계산합니다. <br>
     *
     * @returns {number} 윗면 면적 (0 이상). `getBottomArea`와 같은 기준의 값 <br>
     */
    getTopArea() {
        // 별도 윗면적이 있는경우
        if (defined(this.#topVertices)) {
            const topPolygon = normalizePolygon(this.#topVertices);
            if (topPolygon.length < 3) return 0;
            return getPolygonArea(topPolygon) * this.#googleScale * this.#googleScale;
        }
        const baseArea = this.getBottomArea();
        return baseArea * this.#topScale * this.#topScale;
    }

    /**
     * 현재 형상으로 실제 튜브 외곽선 객체를 생성합니다. <br>
     * 단면 테두리와 원본 좌표에서 선별한 실제 모서리를 표시하며 같은 평면의 내부 삼각분할선은 제외합니다. <br>
     * 직접 교체한 일반 형상에는 공통 모서리 추출 규칙을 적용합니다. <br>
     * 선 색상은 `lineColor`, 두께는 `outlineType`의 미터·픽셀 단위로 `lineWidth`를 사용합니다. <br>
     * 등록·자식 연결·기존 외곽선 해제는 공통 컨트롤러가 담당합니다. <br>
     *
     * @override
     *
     * @param {import('three').BufferGeometry} geometry 현재 본체 형상
     * @returns {UGeometryOutlineMesh | undefined} 모서리 튜브 외곽선. 모서리가 없으면 undefined
     *
     * @ignore
     */
    _createOutline(geometry) {
        const indices = /** @type {Array<number> | undefined} */ (geometry.userData.loftOutlineIndices);
        if (!Array.isArray(indices)) {
            // 직접 교체한 일반 형상은 공통 모서리 생성 규칙을 사용합니다.
            return INTERNAL.createEdgeTubeOutline(this, geometry, 1, true);
        }

        const position = geometry.getAttribute('position');
        const positions = new Float32Array(indices.length * 3);
        for (let i = 0; i < indices.length; i++) {
            positions[i * 3] = position.getX(indices[i]);
            positions[i * 3 + 1] = position.getY(indices[i]);
            positions[i * 3 + 2] = position.getZ(indices[i]);
        }
        const edges = new THREE.BufferGeometry();
        edges.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        try {
            // 선별한 경계에도 공통 튜브의 스타일·깊이·해제 처리를 적용합니다.
            return INTERNAL.createEdgeTubeOutlineMesh(this, geometry, edges, true);
        } finally {
            edges.dispose();
        }
    }
    /**
     * 이 도형이 생성한 외곽선(`_outline`)을 제거하고 자원을 해제합니다. <br>
     * 사용자가 추가한 다른 자식 선 객체는 유지합니다. <br>
     * 외곽선 표시 여부(`outline`)는 변경하지 않으므로 다음 형상 갱신 시 외곽선이 다시 생성될 수 있습니다. <br>
     * 외곽선 표시를 끄는 경우에는 `setOutline(false)`를 사용합니다. <br>
     */
    clearOutline() {
        this._outlineController._dispose();
    }

    /**
     * 도형의 재질·지오메트리와 외곽선 등 자식 객체의 자원을 해제하고, 등록된 이벤트 리스너를 제거합니다. <br>
     * 해제가 완료되면 `isDisposed`가 `true`가 됩니다. <br>
     * 레이어에서 도형을 제거하지 않으므로, 레이어에 추가한 도형은 먼저 레이어에서 제거하십시오. <br>
     */
    dispose() {
        if (this._disposed) return;
        this._disposed = true;
        // UMesh mixin의 전체 정리를 중복 호출하지 않고 Three.js의 해제 알림을 실행한다.
        THREE.Mesh.prototype.dispose.call(this);
        UDEF.disposeResource(this);
    }

    /**
     * 다각형 로프트 형상을 시각적으로 확인하기 위한 테스트 메서드입니다. <br>
     * 바닥면·윗면 조합 11가지를 생성해 장면에 추가합니다. <br>
     *
     * @param {boolean} showLog 진행 로그 콘솔 출력 여부 <br>
     * @param {import('@U3dApp').U3dApp} app 테스트 도형을 추가할 앱 <br>
     * @returns {boolean} 모든 테스트 케이스를 생성했으면 `true` <br>
     *
     * @ignore
     */
    __testPolygonLoftGeometry(showLog, app) {
        const scene = app?.getScene?.();
        if (!scene || typeof app?.getGeographicToWorld !== 'function') {
            if (showLog) {
                console.warn('[__testPolygonLoftGeometry] app/renderer/scene/camera 가 없어 memory 검증을 수행할 수 없습니다.');
            }
            return false;
        }

        const centerLon = 126.9393;
        const centerLat = 37.5194;

        // ── 좌표 변환 헬퍼 ─────────────────────────────────────────────
        /**
         * 경위도(+고도)를 월드 좌표(Vector3)로 변환합니다. <br>
         *
         * @param {number} lon
         * @param {number} lat
         * @param {number} [height=0]
         * @returns {import('three').Vector3}
         */
        const getWorld = (lon, lat, height = 0) => {
            const world = app.getGeographicToWorld(lon, lat, height);
            return new THREE.Vector3(world.x, world.y, world.z ?? 0);
        };

        // ── 씬에 로프트 지오메트리 추가 ────────────────────────────────
        /**
         * @param {Array<import('three').Vector3>} vertices - 하단 정점들 <br>
         * @param {Array<import('three').Vector3>} topVertices - 상단 정점들 <br>
         * @param {import('three').ColorRepresentation} [color='#ff6b2d'] <br>
         * @param {number} [opacity=0.75]
         * @returns {U3dPolygonLoftGeometry}
         */
        const addLoft = (vertices, topVertices, color = '#ff6b2d', opacity = 0.75) => {
            const loft = new U3dPolygonLoftGeometry({
                color,
                opacity,
                outline: true,
                vertices,
                topVertices
            });
            const geoMesh = /** @type {import('@UMesh').UMesh} */ (/** @type {unknown} */ (loft));
            geoMesh.frustumCulled = false;
            scene.add(geoMesh);
            return loft;
        };

        // ── 도형(다각형 정점 목록) 생성 팩토리 ─────────────────────────
        /** @type {any} */
        const shapes = {
            /**
             * 사각형 생성 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} w
             * @param {number} h
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            rect: (lon, lat, w, h, z = 0) => ([
                getWorld(lon - w, lat - h, z),
                getWorld(lon + w, lat - h, z),
                getWorld(lon + w, lat + h, z),
                getWorld(lon - w, lat + h, z)
            ]),

            /**
             * 마름모 생성 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} rx
             * @param {number} ry
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            diamond: (lon, lat, rx, ry, z = 0) => ([
                getWorld(lon, lat + ry, z),
                getWorld(lon + rx, lat, z),
                getWorld(lon, lat - ry, z),
                getWorld(lon - rx, lat, z)
            ]),

            /**
             * 정육각형 생성 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} rx
             * @param {number} ry
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            hex: (lon, lat, rx, ry, z = 0) => {
                const pts = [];
                for (let i = 0; i < 6; i++) {
                    const angle = -Math.PI / 2 + (Math.PI * 2 * i / 6);
                    pts.push(getWorld(lon + Math.cos(angle) * rx, lat + Math.sin(angle) * ry, z));
                }
                return pts;
            },

            /**
             * 8각 별 모양 생성 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} outerX
             * @param {number} outerY
             * @param {number} innerX
             * @param {number} innerY
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            star8: (lon, lat, outerX, outerY, innerX, innerY, z = 0) => ([
                getWorld(lon, lat + outerY, z),
                getWorld(lon + innerX, lat + innerY, z),
                getWorld(lon + outerX, lat, z),
                getWorld(lon + innerX, lat - innerY, z),
                getWorld(lon, lat - outerY, z),
                getWorld(lon - innerX, lat - innerY, z),
                getWorld(lon - outerX, lat, z),
                getWorld(lon - innerX, lat + innerY, z)
            ]),

            /**
             * 삼각형 생성 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} rx
             * @param {number} ry
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            triangle: (lon, lat, rx, ry, z = 0) => ([
                getWorld(lon, lat + ry, z),
                getWorld(lon + rx, lat - ry, z),
                getWorld(lon - rx, lat - ry, z)
            ]),

            /**
             *  L자 모양 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} w
             * @param {number} h
             * @param {number} notchW
             * @param {number} notchH
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            lShape: (lon, lat, w, h, notchW, notchH, z = 0) => ([
                getWorld(lon - w, lat - h, z),
                getWorld(lon + w, lat - h, z),
                getWorld(lon + w, lat - notchH, z),
                getWorld(lon - notchW, lat - notchH, z),
                getWorld(lon - notchW, lat + h, z),
                getWorld(lon - w, lat + h, z)
            ]),


            /**
             * 기울어진 사각형 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} w
             * @param {number} h
             * @param {number} [skewX=0]
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            thinRect: (lon, lat, w, h, skewX = 0, z = 0) => ([
                getWorld(lon - w + skewX, lat - h, z),
                getWorld(lon + w + skewX, lat - h, z),
                getWorld(lon + w - skewX, lat + h, z),
                getWorld(lon - w - skewX, lat + h, z)
            ]),

            /**
             * 7각형 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {number} rx
             * @param {number} ry
             * @param {number} [z=0]
             * @returns {Array<import('three').Vector3>}
             */
            irregular7: (lon, lat, rx, ry, z = 0) => ([
                getWorld(lon - rx * 0.82, lat - ry * 0.52, z),
                getWorld(lon - rx * 0.18, lat - ry * 0.92, z),
                getWorld(lon + rx * 0.74, lat - ry * 0.70, z),
                getWorld(lon + rx * 0.50, lat - ry * 0.10, z),
                getWorld(lon + rx * 0.86, lat + ry * 0.76, z),
                getWorld(lon - rx * 0.08, lat + ry * 0.94, z),
                getWorld(lon - rx * 0.70, lat + ry * 0.22, z)
            ]),

            /**
             * 임의 정점 폴리곤 생성 팩토리 <br>
             *
             * @param {number} lon
             * @param {number} lat
             * @param {Array<Array<number>>} points
             * @param {number} z
             * @returns {Array<import('three').Vector3>}
             */
            custom: (lon, lat, points, z = 0) => points.map(([dLon, dLat]) => getWorld(lon + dLon, lat + dLat, z))
        };

        // 각 테스트 케이스가 화면에서 겹치지 않도록 중심 좌표에 더할 오프셋 목록
        const offsets = [
            [-0.0027, 0.0018], [-0.0009, 0.0018], [0.0009, 0.0018], [0.0027, 0.0018],
            [-0.0027, 0.0000], [-0.0009, 0.0000], [0.0009, 0.0000], [0.0027, 0.0000],
            [-0.0018, -0.0018], [0.0000, -0.0018], [0.0018, -0.0018]
        ];

        // ── 테스트 케이스 정의 (하단 도형 → 상단 도형) ──────────────────
        // bottom/top: { shape: shapeName, args: [...] } (z는 각각 0 / 180 고정)
        /** @type {Array<{name: string, color: import('three').ColorRepresentation, bottom: any, top: any}>} */
        const cases = [
            {
                name: 'rect -> diamond',
                color: '#ff6b2d',
                bottom: { shape: 'rect', args: [0.00040, 0.00028] },
                top: { shape: 'diamond', args: [0.00024, 0.00018] }
            },
            {
                name: 'rect -> star8',
                color: '#ff8a3d',
                bottom: { shape: 'rect', args: [0.00040, 0.00028] },
                top: { shape: 'star8', args: [0.00026, 0.00020, 0.00010, 0.00007] }
            },
            {
                name: 'hex -> star8',
                color: '#ffb347',
                bottom: { shape: 'hex', args: [0.00034, 0.00028] },
                top: { shape: 'star8', args: [0.00028, 0.00022, 0.00011, 0.00008] }
            },
            {
                name: 'triangle -> rect',
                color: '#ff5e5b',
                bottom: { shape: 'triangle', args: [0.00032, 0.00028] },
                top: { shape: 'rect', args: [0.00026, 0.00020] }
            },
            {
                name: 'rect -> skew diamond',
                color: '#f97316',
                bottom: { shape: 'rect', args: [0.00040, 0.00028] },
                top: {
                    shape: 'custom',
                    args: [[
                        [0.00006, 0.00022],
                        [0.00030, 0.00002],
                        [-0.00003, -0.00022],
                        [-0.00028, -0.00001]
                    ]]
                }
            },
            {
                name: 'rect -> small top',
                color: '#fb923c',
                bottom: { shape: 'rect', args: [0.00040, 0.00028] },
                top: { shape: 'rect', args: [0.00014, 0.00010] }
            },
            {
                name: 'rect -> L top',
                color: '#ef4444',
                bottom: { shape: 'rect', args: [0.00042, 0.00030] },
                top: { shape: 'lShape', args: [0.00030, 0.00023, 0.00006, 0.00002] }
            },
            {
                name: 'L bottom -> rect',
                color: '#dc2626',
                bottom: { shape: 'lShape', args: [0.00038, 0.00028, 0.00008, 0.00002] },
                top: { shape: 'rect', args: [0.00025, 0.00018] }
            },
            {
                name: 'irregular7 -> thin rect',
                color: '#f59e0b',
                bottom: { shape: 'irregular7', args: [0.00042, 0.00030] },
                top: { shape: 'thinRect', args: [0.00034, 0.00007, 0.00010] }
            },
            {
                name: 'thin rect -> irregular7',
                color: '#eab308',
                bottom: { shape: 'thinRect', args: [0.00040, 0.00006, -0.00008] },
                top: { shape: 'irregular7', args: [0.00030, 0.00024] }
            },
            {
                name: 'triangle -> L top',
                color: '#fb7185',
                bottom: { shape: 'triangle', args: [0.00038, 0.00030] },
                top: { shape: 'lShape', args: [0.00026, 0.00022, 0.00004, 0.00004] }
            }
        ];

        /**
         * 케이스 정의를 실제 도형 정점 배열로 변환합니다. <br>
         *
         * @param {{shape: string, args: Array<any>}} def - shape 이름과 인자 목록 <br>
         * @param {number} lon
         * @param {number} lat
         * @param {number} z
         * @returns {Array<import('three').Vector3>}
         */
        const buildShape = ({ shape, args }, lon, lat, z) => shapes[/** @type {any} */(shape)](lon, lat, ...args, z);

        // ── 케이스 실행 ──────────────────────────────────────────────
        const created = cases.map((testCase, i) => {
            const [dx, dy] = offsets[i];
            const lon = centerLon + dx;
            const lat = centerLat + dy;

            const bottomVertices = buildShape(testCase.bottom, lon, lat, 0);
            const topVertices = buildShape(testCase.top, lon, lat, 180);

            return {
                name: testCase.name,
                loft: addLoft(bottomVertices, topVertices, testCase.color)
            };
        });

        if (showLog) {
            console.log('__testPolygonLoftGeometry', created);
        }

        return created.length === cases.length;
    }
}

subExtends(U3dPolygonLoftGeometry, UMesh);

/**
 * 링구조 제거 <br>
 *
 * @param {Array<WorldPositionVector3>} points
 * @returns {Array<WorldPositionVector3>}
 */
function normalizePolygon(points) {
    if (points.length < 2) return points;
    const first = points[0];
    const last = points[points.length - 1];
    if (first.x === last.x && first.y === last.y && first.z === last.z) {
        return points.slice(0, -1);
    }
    return points.slice();
}

/**
 * 계산된 아랫면, 윗면, 측면 삼각형을 중심 기준 로컬 좌표의 버퍼로 변환합니다. <br>
 * 큰 절대 좌표의 양자화 오차를 줄이도록 Float32 변환 전에 중심을 뺍니다. <br>
 * 외곽선의 정점 연결은 원본 좌표에서 선별하여 형상과 함께 보관합니다. <br>
 *
 * @param {Loft_Geom_Slices} slices 월드 좌표(EPSG:3857) 단면과 삼각형 정보 <br>
 * @param {WorldPositionVector3} center 로컬 좌표의 원점으로 사용할 월드 좌표(EPSG:3857) 중심 <br>
 * @returns {import('@union3d/core/geometry/UBufferGeometry').UBufferGeometry} 로컬 좌표 형상 <br>
 */
function buildPolygonLoftGeometry(slices, center) {
    const topPoints = slices.topPoints;
    const bottomPoints = slices.bottomPoints;
    const topFaces = slices.topFaces;
    const bottomFaces = slices.bottomFaces;
    const sideFaces = slices.sideFaces;

    /** @type {Array<number>} */
    const positions = [];

    // 아랫면 삼각형 추가
    for (const face of bottomFaces) {
        positions.push(
            bottomPoints[face[2]].x, bottomPoints[face[2]].y, bottomPoints[face[2]].z,
            bottomPoints[face[1]].x, bottomPoints[face[1]].y, bottomPoints[face[1]].z,
            bottomPoints[face[0]].x, bottomPoints[face[0]].y, bottomPoints[face[0]].z
        );
    }

    // 윗면 삼각형 추가
    for (const face of topFaces) {
        positions.push(
            topPoints[face[0]].x, topPoints[face[0]].y, topPoints[face[0]].z,
            topPoints[face[1]].x, topPoints[face[1]].y, topPoints[face[1]].z,
            topPoints[face[2]].x, topPoints[face[2]].y, topPoints[face[2]].z
        );
    }

    // 측면 삼각형 추가
    for (const face of sideFaces) {
        positions.push(
            face[0].x, face[0].y, face[0].z,
            face[1].x,  face[1].y, face[1].z,
            face[2].x, face[2].y, face[2].z
        );
    }

    // 렌더 버퍼를 만들기 전에 단면 테두리와 실제 면의 접힘에 맞는 외곽선 연결을 보관합니다.
    const outlineIndices = LOFT_INTERNAL.buildOutlineIndices(slices, positions);

    // 일반 숫자 배열에서 먼저 이동해야 Float32 양자화로 사라진 좌표를 나중에 복원하는 문제가 없다.
    for (let i = 0; i < positions.length; i += 3) {
        positions[i] -= center.x;
        positions[i + 1] -= center.y;
        positions[i + 2] -= center.z;
    }

    const geometry = new UBufferGeometry().setName('U3dPolygonLoftGeometry');
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.userData.loftOutlineIndices = outlineIndices;
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
}

/**
 * 입력 폴리곤, 높이, 윗면 스케일/정점을 바탕으로 <br>
 * loft geometry 조립에 필요한 top/bottom/side 면 데이터를 계산하는 함수 <br>
 *
 * @param {Array<WorldPositionVector3>} polygon 바닥면 폴리곤 정점 배열 <br>
 * @param {number} height 윗면을 올릴 높이 <br>
 * @param {number} topScale topPolygon이 없을 때 윗면 크기에 적용할 스케일 <br>
 * @param {Array<WorldPositionVector3>} [topPolygon] 윗면 폴리곤 정점 배열 <br>
 * @returns {Loft_Geom_Slices} top/bottom/side 정점 및 face 정보 <br>
 */
function buildPolygonLoftSlices(polygon, height, topScale, topPolygon) {
    const center = getPolygonCenter(polygon);

    //바닥 폴리곤 정점 정리
    const bottomPoints = normalizePolygonClockwise(polygon);

    //윗면 폴리곤 생성
    let topPoints;
    if (defined(topPolygon)) {
        topPoints = alignTopPolygon(bottomPoints, topPolygon);
    } else {
        // topScale이 1이면 스케일 연산을 생략해 바닥과 정확히 같은 XY를 유지한다(월드 좌표에서는 center 기준 연산이 ulp 오차를 남긴다).
        topPoints = normalizePolygonClockwise(
            polygon.map((point) => {
                return topScale === 1
                    ? new THREE.Vector3(point.x, point.y, point.z + height)
                    : new THREE.Vector3(
                        center.x + (point.x - center.x) * topScale,
                        center.y + (point.y - center.y) * topScale,
                        point.z + height
                    );
            })
        );
    }

    //바닥면 삼각분할
    const bottomContour2D = bottomPoints.map((point) => new THREE.Vector2(point.x, point.y));
    //윗면 삼각분할
    const topContour2D = topPoints.map((point) => new THREE.Vector2(point.x, point.y));
    const bottomFaces = /** @type {Double_Array<number>} */ (THREE.ShapeUtils.triangulateShape(bottomContour2D, []));
    const topFaces = /** @type {Double_Array<number>} */ (THREE.ShapeUtils.triangulateShape(topContour2D, []));

    // 바닥과 윗면을 잇는 측면 삼각형 계산
    const bridge = buildLoftSideBridge(bottomPoints, topPoints);
    return {
        topPoints,
        bottomPoints,
        topFaces,
        bottomFaces,
        sideFaces: bridge.faces,
        sideEdges: bridge.sideEdges
    };
}

/**
 * 폴리곤 정점들의 평균 중심점을 계산하는 함수 <br>
 *
 * @param {Array<WorldPositionVector3>} polygon 중심점을 계산할 폴리곤 정점 배열 <br>
 * @returns {WorldPositionVector3} 중심점 <br>
 */
function getPolygonCenter(polygon) {
    const center = new THREE.Vector3();
    for (const point of polygon) {
        center.x += point.x;
        center.y += point.y;
        center.z += point.z;
    }
    center.divideScalar(polygon.length);
    return center;
}

/**
 * 폴리곤의 2D 면적(x/y축 기준 면적)을 계산하는 함수 . <br>
 * x/y 좌표만 사용하며, 정점 순서와 관계없이 항상 양수 면적을 반환합니다. <br>
 *
 * @param {Array<WorldPositionVector3>} polygon 면적을 계산할 폴리곤 정점 배열 <br>
 * @returns {number} 폴리곤 2D 면적 (양수) <br>
 */
function getPolygonArea(polygon) {
    return Math.abs(getPolygonSignedArea(polygon));
}

/**
 * 폴리곤의 부호 있는 2D 면적을 계산합니다. <br>
 *
 * @param {Array<WorldPositionVector3>} polygon polygon 계산할 폴리곤 정점 배열 <br>
 * @returns {number} 부호 있는 2D 면적 <br>
 */
function getPolygonSignedArea(polygon) {
    let area = 0;
    const count = polygon.length;
    for (let i = 0; i < count; i++) {
        const current = polygon[i];
        const next = polygon[(i + 1) % count];
        area += current.x * next.y - next.x * current.y;
    }
    return area / 2;
}

/**
 * 윗면을 시계 방향으로 정렬하고 바닥면에 맞춰 시작 정점을 선택합니다. <br>
 * 정점 수와 순환 순서의 XY가 정확히 같으면 높이에 관계없이 같은 XY 정점의 대응을 우선합니다. <br>
 * 그 외에는 측면 연결 비용이 최소인 시작 정점을 사용합니다. <br>
 *
 * @param {Array<WorldPositionVector3>} bottomPolygon 기준이 되는 바닥면 폴리곤 정점 배열 <br>
 * @param {Array<WorldPositionVector3>} topPolygon 윗면 폴리곤 정점 배열 <br>
 * @returns {Array<WorldPositionVector3>} 정렬된 윗면 정점 배열 <br>
 */
function alignTopPolygon(bottomPolygon, topPolygon) {
    const orientedTopPolygon = normalizePolygonClockwise(topPolygon);
    if (bottomPolygon.length === orientedTopPolygon.length) {
        const matchedOffset = orientedTopPolygon.findIndex((_, offset) => bottomPolygon.every((point, index) => {
            const topPoint = orientedTopPolygon[(index + offset) % orientedTopPolygon.length];
            return point.x === topPoint.x && point.y === topPoint.y;
        }));
        if (matchedOffset !== -1) return rotatePolygon(orientedTopPolygon, matchedOffset);
    }
    const offset = findBestAlignmentOffset(bottomPolygon, orientedTopPolygon);
    return rotatePolygon(orientedTopPolygon, offset);
}

/**
 * 폴리곤 정점 배열의 시작 정점을 바꾸는 함수입니다. <br>
 * 폴리곤 형상은 유지하고, loft 측면 연결에 사용할 첫 번째 정점만 offset 위치로 맞춥니다. <br>
 *
 * @param {Array<WorldPositionVector3>} polygon 시작 정점을 바꿀 폴리곤 정점 배열 <br>
 * @param {number} offset 결과 배열의 첫 정점으로 사용할 원본 정점 인덱스 <br>
 * @returns {Array<WorldPositionVector3>} 시작 정점이 변경된 새 정점 배열 <br>
 */
function rotatePolygon(polygon, offset) {
    if (polygon.length === 0) return [];
    const normalizedOffset = ((offset % polygon.length) + polygon.length) % polygon.length;
    return polygon.map((_, index) => toVector3(polygon[(index + normalizedOffset) % polygon.length]));
}
/**
 * 폴리곤 정점 순서를 시계 방향으로 정규화합니다. <br>
 *
 * @param {Array<WorldPositionVector3>} polygon 정규화 할 폴리곤 정점 배열 <br>
 * @returns {Array<WorldPositionVector3>} 시계 방향으로 정렬된 새 정점 배열 <br>
 */
function normalizePolygonClockwise(polygon) {
    if (polygon.length < 3) {
        return polygon.map(toVector3);
    }
    if (getPolygonSignedArea(polygon) <= 0) {
        return polygon.map(toVector3);
    }
    return [
        toVector3(polygon[0]),
        ...polygon.slice(1).reverse().map(toVector3)
    ];
}

/**
 * 윗면 폴리곤에서 바닥면과 가장 자연스럽게 연결될 시작 정점 위치를 찾는 함수입니다. <br>
 * 윗면 정점 배열의 모든 시작 위치를 시험하고, bridge 비용이 가장 작은 시작 정점 인덱스를 반환합니다 <br>
 *
 * @param {Array<WorldPositionVector3>} bottomPolygon 기준이 되는 바닥면 폴리곤 정점 배열 <br>
 * @param {Array<WorldPositionVector3>} candidatePolygon 시작 위치를 찾을 윗면 폴리곤 정점 배열 <br>
 * @returns {number} 윗면 정점 배열에서 첫 번째 정점으로 사용할 인덱스 <br>
 */
function findBestAlignmentOffset(bottomPolygon, candidatePolygon) {
    if (candidatePolygon.length === 0) return 0;

    let bestOffset = 0;
    let bestCost = Number.POSITIVE_INFINITY;

    for (let offset = 0; offset < candidatePolygon.length; offset++) {
        const rotated = rotatePolygon(candidatePolygon, offset);
        const { cost: totalCost } = buildLoftSideBridge(bottomPolygon, rotated);

        if (totalCost < bestCost) {
            bestCost = totalCost;
            bestOffset = offset;
        }
    }

    return bestOffset;
}

/**
 * 바닥면과 윗면 폴리곤 배열을 연결하는 측면 bridge를 생성합니다. <br>
 * 정점 수가 같으면 정렬된 대응점끼리 사각 패널을 만들고 두 삼각형으로 나눕니다. <br>
 * 정점 수가 다르면 면적 합이 가장 작은 연결 경로에서 사각·삼각 패널을 구성합니다. <br>
 * 측면 연결 경로와 패널 경계 선분을 함께 반환합니다. <br>
 *
 * @param {Array<WorldPositionVector3>} bottomPoints 아랫면 폴리곤 정점 배열 (시계 방향) <br>
 * @param {Array<WorldPositionVector3>} topPoints 윗면 폴리곤 정점 배열 (시계 방향) <br>
 * @returns {Loft_Bridge}
 */
function buildLoftSideBridge(bottomPoints, topPoints) {
    /** @type {Double_Array<WorldPositionVector3>} */
    const faces = [];
    /** @type {Array<{bottomIndex: number, topIndex: number}>} */
    const path = [];
    /** @type {Double_Array<WorldPositionVector3>} */
    const sideEdges = [];

    if (bottomPoints.length < 2 || topPoints.length < 2) {
        return {cost: 0, faces, path, sideEdges};
    }

    const bottomLength = bottomPoints.length;
    const topLength = topPoints.length;
    const bottomLoop = [...bottomPoints, bottomPoints[0]];
    const topLoop = [...topPoints, topPoints[0]];

    // 정점 수가 같은 단면은 대응점끼리 패널을 구성하여 측면 연결을 고정합니다.
    if (bottomLength === topLength) {
        let cost = 0;
        path.push({bottomIndex: 0, topIndex: 0});
        for (let i = 0; i < bottomLength; i++) {
            const bottom = bottomLoop[i];
            const bottomNext = bottomLoop[i + 1];
            const top = topLoop[i];
            const topNext = topLoop[i + 1];
            sideEdges.push([bottom, top]);
            cost += getBridgeTriangleCost(bottom, top, topNext);
            cost += getBridgeTriangleCost(bottom, bottomNext, topNext);
            pushBridgeTriangle(faces, bottom, top, topNext, top, topNext);
            pushBridgeTriangle(faces, bottom, bottomNext, topNext, bottom, bottomNext);
            path.push({bottomIndex: i, topIndex: i + 1});
            path.push({bottomIndex: i + 1, topIndex: i + 1});
        }
        return {cost, faces, path, sideEdges};
    }

    const dp = Array.from({length: bottomLength + 1}, () => Array(topLength + 1).fill(Number.POSITIVE_INFINITY));
    const prev = Array.from({length: bottomLength + 1}, () => Array(topLength + 1).fill(''));
    dp[0][0] = 0;

    for (let i = 1; i <= bottomLength; i++) {
        dp[i][0] = dp[i - 1][0] + getBridgeTriangleCost(bottomLoop[i - 1], bottomLoop[i], topLoop[0]);
        prev[i][0] = 'bottom';
    }

    for (let j = 1; j <= topLength; j++) {
        dp[0][j] = dp[0][j - 1] + getBridgeTriangleCost(bottomLoop[0], topLoop[j - 1], topLoop[j]);
        prev[0][j] = 'top';
    }

    for (let i = 1; i <= bottomLength; i++) {
        for (let j = 1; j <= topLength; j++) {
            const bottomAdvanceCost = dp[i - 1][j] + getBridgeTriangleCost(bottomLoop[i - 1], bottomLoop[i], topLoop[j]);
            const topAdvanceCost = dp[i][j - 1] + getBridgeTriangleCost(bottomLoop[i], topLoop[j - 1], topLoop[j]);

            if (bottomAdvanceCost <= topAdvanceCost) {
                dp[i][j] = bottomAdvanceCost;
                prev[i][j] = 'bottom';
            } else {
                dp[i][j] = topAdvanceCost;
                prev[i][j] = 'top';
            }
        }
    }

    let bottomIndex = bottomLength;
    let topIndex = topLength;
    path.push({bottomIndex, topIndex});
    while (bottomIndex > 0 || topIndex > 0) {
        if (prev[bottomIndex][topIndex] === 'bottom') {
            pushBridgeTriangle(faces, bottomLoop[bottomIndex - 1], bottomLoop[bottomIndex], topLoop[topIndex], bottomLoop[bottomIndex - 1], bottomLoop[bottomIndex]);
            bottomIndex--;
        } else {
            pushBridgeTriangle(faces, bottomLoop[bottomIndex], topLoop[topIndex - 1], topLoop[topIndex], topLoop[topIndex - 1], topLoop[topIndex]);
            topIndex--;
        }
        path.push({bottomIndex, topIndex});
    }

    faces.reverse();
    path.reverse();
    for (let i = 0; i < path.length - 1;) {
        const start = path[i];
        sideEdges.push([bottomLoop[start.bottomIndex], topLoop[start.topIndex]]);
        const next = path[i + 2];
        // 아랫면과 윗면을 각각 한 번 진행한 두 삼각형은 하나의 사각 패널이다.
        // 중간 연결은 패널 내부 대각선이므로 sideEdges에서 제외한다. 나머지는 삼각 패널이다.
        i += next && next.bottomIndex === start.bottomIndex + 1 && next.topIndex === start.topIndex + 1 ? 2 : 1;
    }
    return {
        cost: dp[bottomLength][topLength],
        faces,
        path,
        sideEdges
    };
}

/**
 *  측면 브리지를 구성하는 삼각형 face를 추가하는 함수 <br>
 *  edgeStart -> edgeEnd 외곽선 방향을 기준으로 2D 바깥 방향을 계산합니다. <br>
 *
 * @param {Double_Array<WorldPositionVector3>} faces
 * @param {WorldPositionVector3} a 삼각형 첫 번째 정점 <br>
 * @param {WorldPositionVector3} b 삼각형 두 번째 정점 <br>
 * @param {WorldPositionVector3} c 삼각형 세 번째 정점 <br>
 * @param {WorldPositionVector3} edgeStart 바깥 방향 판단에 사용할 외곽 edge 시작점 <br>
 * @param {WorldPositionVector3} edgeEnd 바깥 방향 판단에 사용할 외곽 edge 끝점 <br>
 */
function pushBridgeTriangle(faces, a, b, c, edgeStart, edgeEnd) {
    // 삼각형의 면적이 0에 가까우면 퇴화 삼각형으로 판정 -> 조기 종료
    if (getBridgeTriangleCost(a, b, c) <= 1e-9) return;

    const normal = TEMP_BRIDGE_NORMAL.crossVectors(
        TEMP_BRIDGE_AB.subVectors(b, a),
        TEMP_BRIDGE_AC.subVectors(c, a)
    );
    const edge = TEMP_BRIDGE_EDGE.subVectors(edgeEnd, edgeStart);
    const outward = TEMP_BRIDGE_OUTWARD.set(-edge.y, edge.x, 0);

    if (outward.lengthSq() > 1e-12 && normal.dot(outward) < 0) {
        faces.push([a.clone(), c.clone(), b.clone()]);
        return;
    }

    faces.push([a.clone(), b.clone(), c.clone()]);
}

/**
 *  Bridge 후보 삼각형의 비용을 반환하는 메서드 <br>
 *
 * @param {WorldPositionVector3} a
 * @param {WorldPositionVector3} b
 * @param {WorldPositionVector3} c
 * @returns {number}
 */
function getBridgeTriangleCost(a, b, c) {
    TEMP_BRIDGE_AB.subVectors(b, a);
    TEMP_BRIDGE_AC.subVectors(c, a);
    return TEMP_BRIDGE_AB.cross(TEMP_BRIDGE_AC).length() * 0.5;
}

/**
 * vectorLike 형태을 three.js Vector3로 바꾸는 함수 <br>
 *
 * @param {import('three').Vector3Like | import('three').Vector3} point
 * @returns {import('three').Vector3}
 */
function toVector3(point) {
    // 이미 THREE.Vector3(혹은 clone을 가진 객체)면 그대로 clone
    if (typeof /**@type{import('three').Vector3}*/(point).clone === "function") {
        return /**@type{import('three').Vector3}*/(point).clone();
    }
    // VectorLike({x, y, z})인 경우 Vector3로 변환
    return new THREE.Vector3(point.x, point.y, point.z ?? 0);
}

export {U3dPolygonLoftGeometry};
