//@ts-check
import * as THREE from 'three';
import {INTERNAL} from '@union3d/app/UCameraTrackMode.internal';
import {UInstancedMesh} from '@union3d/core/mesh/UInstancedMesh';
import {TransformControls} from '@union3d/lib/three/controls/TransformControls';
import {UMathEngine} from '@union3d/math/UMathEngine';

/** @typedef {{progress: number, endProgress?: number, target: import('three').Vector3}} CameraTrackLookAtKeyframe */

const TURN_RADIUS = 0.06;
const CURVE_ROTATION_DIVISIONS = Math.ceil(1 / TURN_RADIUS);
const CURVE_REVERSAL_DOT = -0.999;
const LOOK_AT_MAX_DIRECT_GAP = 0.1;
const DEFAULT_LOOK_AT_BLEND_PERCENT = 10;
const MIN_LOOK_AT_BLEND_PERCENT = 5;
const MAX_LOOK_AT_BLEND_PERCENT = 30;
const DEFAULT_POINT_SIZE = 100;
const TRACK_POINT_COLOR = new THREE.Color(0x00a9bd);
const SELECTED_TRACK_POINT_COLOR = new THREE.Color(0x9cf5fc);
const TRACK_UNDO_LIMIT = 50;
const POINT_CLICK_TOLERANCE = 6;
const TRACK_POINT_VIEW_HEIGHT_METERS = 100;
const TRACK_POINT_VIEW_TILT_DEGREES = 20;
const ZERO_OFFSET = {x: 0, y: 0, z: 0};

/**
 * 앱이 소유하는 트랙 편집과 카메라 미리보기 제어입니다.
 * 표준 Three.js 곡선을 사용하며 앱의 메인 카메라 참조는 교체하지 않습니다.
 *
 * @ignore
 */
class UCameraTrackMode {
    #app;
    /** @type {UCameraTrackModeViewHandle | null | undefined} */
    #view;
    /** @type {Array<import('three').Vector3>} */
    #points = [];
    /** @type {Array<() => void>} */
    #trackUndo = [];
    /** @type {Array<number>} */
    #curvePointIndices = [];
    /** @type {Array<number>} */
    #curveReversalProgresses = [];
    #selectedIndex = -1;
    /** @type {UCameraTrackModeViewState['tool']} */
    #tool = 'draw';
    #duration = 10;
    #speed = 10;
    /** @type {UCameraTrackModeViewState['timingMode']} */
    #timingMode = 'speed';
    /** @type {Array<number | null>} */
    #segmentSpeeds = [];
    /** @type {Array<number>} */
    #pointStops = [];
    /** @type {Array<number>} */
    #pointProgresses = [];
    /** @type {UCameraTrackModeMotionProfile | null} */
    #motionProfile = null;
    #motionElapsed = 0;
    #distance = 0;
    /** @type {UCameraTrackModePath['distanceSamples']} */
    #distanceSamples = [];
    #distanceBetweenMeters;
    #height = 5;
    #pointSize = DEFAULT_POINT_SIZE;
    #loop = false;
    #smooth = true;
    #progress = 0;
    #playing = false;
    /** @type {(() => void) | null} */
    #cancelRecordingFinish = null;
    /** @type {1 | -1} */
    #playbackDirection = 1;
    /** @type {number | null} */
    #lastTime = null;
    /** @type {UCameraTrackModePreview | null} */
    #preview = null;
    /** @type {UCameraTrackModePath['curve']} */
    #curve = null;
    #length = 0;
    #message = '';
    /** @type {UCameraTrackModeGesture | null} */
    #gesture = null;
    /** @type {{pointerId: number, x: number, y: number, dragged: boolean} | null} */
    #drawGesture = null;
    /** @type {Map<UCameraTrackModeControl, boolean>} */
    #controls = new Map();
    #navigationAllowed = true;
    /** @type {Set<UCameraTrackModeControl>} */
    #suspendedControls = new Set();
    /** @type {Array<() => void>} */
    #listeners = [];
    #group = new THREE.Group();
    #line;
    /** @type {UCameraTrackModePointMesh | null} */
    #trackPointMesh = null;
    /** @type {number | null} */
    #trackPointRadius = null;
    #coloredPointIndex = -1;
    #marker;
    #trackingMarker;
    /** @type {import('three').CanvasTexture} */
    #trackingMarkerTexture;
    /** @type {UCameraTrackModeGizmo | null} */
    #gizmo = null;
    #gizmoTarget = new THREE.Object3D();
    #raycaster = new THREE.Raycaster();
    #plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    #direction = new THREE.Vector3();
    #rotationOrigin = new THREE.Vector3();
    #rotationMatrix = new THREE.Matrix4();
    #baseRotation = new THREE.Quaternion();
    #unshiftedRotation = new THREE.Quaternion();
    #positionOffset = new THREE.Vector3();
    /** @type {U3dAppCameraTrackPositionOffsetSpace} */
    #positionOffsetSpace = 'local';
    #offsetVector = new THREE.Vector3();
    #offsetBasis = new THREE.Quaternion();
    #rotationOffset = new THREE.Vector3();
    #offsetRotation = new THREE.Quaternion();
    #nextRotation = new THREE.Quaternion();
    #lookAtPathRotation = new THREE.Quaternion();
    #lookAtTargetRotation = new THREE.Quaternion();
    #lookAtTrackingReference = new THREE.Quaternion();
    #lookAtLiveRotation = new THREE.Quaternion();
    #curveRotations = Array.from({length: 4}, () => new THREE.Quaternion());
    #screen = new THREE.Vector3();
    /** @type {Map<string, U3dAppCameraTrackEvent>} */
    #events = new Map();
    #eventSequence = 0;
    #eventLoopIndex = 0;
    #eventStartPending = true;
    #eventRevision = 0;
    #emittingEvents = false;
    #eventSelectionVersion = 0;
    #eventPositionRevision = 0;
    /** @type {import('three').Vector3 | null} */
    #fixedTrackingPoint = null;
    /** @type {Array<CameraTrackLookAtKeyframe>} */
    #lookAtKeyframes = [];
    #lookAtBlendPercent = DEFAULT_LOOK_AT_BLEND_PERCENT;
    /** @type {Array<{start: number, end: number, from: CameraTrackLookAtKeyframe, to: CameraTrackLookAtKeyframe}>} */
    #lookAtTransitions = [];
    /** @type {CameraTrackLookAtKeyframe | null} */
    #selectedLookAtKeyframe = null;
    /** @type {{progress: number, endProgress?: number} | null} */
    #trackingPointPicking = null;
    /** @type {import('three').Vector3 | null} */
    #trackingMarkerPoint = null;
    #trackingMarkerRadius = 1;
    #trackingPointSelected = false;
    _disposed = false;
    /** @type {UCameraTrackModeCamera} */
    _camera;

    /**
     * 초기화된 앱의 카메라와 컨트롤을 빌리고 편집 자원을 생성합니다.
     *
     * @param {UCameraTrackModeApp} app 카메라 트랙 모드 시작 조건을 충족한 앱
     * @param {function(import('three').Vector3Like, import('three').Vector3Like): number} distanceBetweenMeters 두 월드 좌표(EPSG:3857) 사이의 3차원 실제 거리(m)를 계산할 함수
     */
    constructor(app, distanceBetweenMeters) {
        this.#app = app;
        this.#distanceBetweenMeters = distanceBetweenMeters;
        this._camera = app.getCamera().clone();
        this._camera.name = 'CameraTrackCamera';
        this.#baseRotation.copy(this._camera.quaternion);
        this.#unshiftedRotation.copy(this._camera.quaternion);
        this.#group.name = 'CameraTrack';
        this.#group.renderOrder = 10000;
        this.#line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0x50dcff, depthTest: false, toneMapped: false}));
        // 작은 카메라 외형만 그려 실제 카메라의 먼 절단면이 편집 화면을 덮지 않게 합니다.
        const vertices = [
            -0.6,-0.4,0, 0.6,-0.4,0, 0.6,-0.4,0, 0.6,0.4,0,
            0.6,0.4,0, -0.6,0.4,0, -0.6,0.4,0, -0.6,-0.4,0,
            -0.6,-0.4,0, -1,-0.7,-1.5, 0.6,-0.4,0, 1,-0.7,-1.5,
            0.6,0.4,0, 1,0.7,-1.5, -0.6,0.4,0, -1,0.7,-1.5,
            -1,-0.7,-1.5, 1,-0.7,-1.5, 1,-0.7,-1.5, 1,0.7,-1.5,
            1,0.7,-1.5, -1,0.7,-1.5, -1,0.7,-1.5, -1,-0.7,-1.5
        ];
        this.#marker = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: 0xffbd66, depthTest: false, toneMapped: false}));
        this.#marker.geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        this.#trackingMarker = this.#createTrackingMarker(app.getContainer().ownerDocument);
        this.#group.add(this.#line, this.#marker);
        for (const child of this.#group.children) {
            child.frustumCulled = false;
            child.renderOrder = 10000;
        }
        try {
            this.#trackPointMesh = this.#createTrackPointMesh();
            this.#view = new INTERNAL.UCameraTrackModeView(app.getContainer(), {
                onAction: action => this.#action(action),
                onSeek: value => this.#seek(value),
                onFocusTrackPoint: () => this.#focusTrackPoint(),
                onOption: (name, value) => {
                    try { this.#setOption(name, value); }
                    catch (error) {
                        if (!(error instanceof RangeError)) throw error;
                        this.#message = error.message;
                        this.#notify();
                    }
                },
                onSelectPoint: index => this.#selectPoint(index),
                onPointChange: (axis, value) => this.#setPointCoordinate(axis, value),
                onOffsetChange: (kind, axis, value) => this._setOffset({[kind]: {[axis]: value}}),
                onPositionOffsetSpaceChange: positionSpace => this._setOffset({positionSpace}),
                onSegmentSpeed: (index, speed) => this.#setSegmentSpeed(index, speed),
                onPointStop: (index, seconds) => this.#setPointStop(index, seconds),
                onExport: () => this.#app.exportCameraTrack(),
                onImport: json => this.#app.importCameraTrack(json),
                onSaveEvent: (originalId, options) => this.#saveEvent(originalId, options),
                onDeleteEvent: id => this._removeEvent(id),
                onFormatEventData: data => data === undefined ? '' : JSON.stringify(UCameraTrackMode.#copyJson(data), null, 2),
                onPickLookAtKeyframe: (progress, endProgress) => this.#pickLookAtKeyframe(progress, endProgress),
                onEditLookAtKeyframe: progress => this.#editLookAtKeyframe(progress),
                onDeleteLookAtKeyframe: progress => this.#deleteLookAtKeyframe(progress)
            });
            app.getSceneComment().add(this.#group);
            // 주석 장면은 깊이를 지우고 그리므로 편집 구체는 모델·지형과 같은 패스에 둡니다.
            // 편집 구체가 장면 표면의 조명에 영향을 주지 않도록 AO 계산에서만 제외합니다.
            app.getExternalScene().add(this.#trackingMarker);
            app.getExternalScene().add(this.#trackPointMesh);
            this.#createGizmo();
            const controls = /** @type {Set<Partial<UCameraTrackModeControl> | null | undefined>} */ (new Set([app.getMapControl(), app._curControl, app._freeFlyControl]));
            for (const control of controls) {
                if (!control || typeof control.enabled !== 'boolean') continue;
                this.#controls.set(/** @type {UCameraTrackModeControl} */ (control), control.enabled);
            }
            this.#stopMotion();
            this.#bindInput();
            this.#rebuild();
        } catch (error) {
            this._dispose();
            throw error;
        }
    }

    #createTrackPointMesh() {
        const geometry = new THREE.SphereGeometry(1, 16, 12);
        const normals = geometry.getAttribute('normal');
        const colors = new Float32Array(normals.count * 3);
        // 장면 조명 설정과 무관하게 구형의 명암을 읽을 수 있게 합니다.
        for (let i = 0; i < normals.count; i++) {
            const light = Math.max(0, normals.getZ(i) * 0.8 - normals.getX(i) * 0.6);
            colors.fill(0.45 + 0.55 * light, i * 3, i * 3 + 3);
        }
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const material = new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false});
        const mesh = new UInstancedMesh(geometry, material, 16, /** @type {import('@union3d/core/mesh/UInstancedMesh').UInstancedMeshCO & {renderer: ReturnType<UCameraTrackModeApp['getRenderer']>}} */ ({name: 'CameraTrackPoints',
            renderer: this.#app.getRenderer(), createEntities: true, useHighLowPosition: false}));
        mesh.userData.exceptAO = true;
        mesh.visible = false;
        return mesh;
    }

    /**
     * 고정 시선 지점을 표시하는 눈 모양 구체와 텍스처를 만듭니다.
     *
     * @param {Document} document 편집 캔버스가 속한 브라우저 문서
     * @returns {import('three').Mesh<import('three').SphereGeometry, import('three').MeshBasicMaterial>} 시선 지점 표시용 구체
     */
    #createTrackingMarker(document) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 96;
        const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
        const shade = ctx.createRadialGradient(34, 27, 3, 40, 40, 68);
        shade.addColorStop(0, '#f6feff');
        shade.addColorStop(0.45, '#b4d6e7');
        shade.addColorStop(0.75, '#638da7');
        shade.addColorStop(1, '#253e58');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, 96, 96);
        ctx.strokeStyle = '#14243a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(19, 48);
        ctx.quadraticCurveTo(48, 12, 77, 48);
        ctx.quadraticCurveTo(48, 84, 19, 48);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(48, 48, 9, 0, 2 * Math.PI);
        ctx.fill();
        this.#trackingMarkerTexture = new THREE.CanvasTexture(canvas);
        this.#trackingMarkerTexture.colorSpace = THREE.SRGBColorSpace;
        const geometry = new THREE.SphereGeometry(1, 24, 16);
        const vertices = geometry.getAttribute('position');
        const uv = geometry.getAttribute('uv');
        // XY 평면에 눈을 투영하여 문양이 구면을 따라 그려지도록 합니다.
        for (let i = 0; i < vertices.count; i++) uv.setXY(i, vertices.getX(i) * 0.5 + 0.5, vertices.getY(i) * 0.5 + 0.5);
        const marker = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({map: this.#trackingMarkerTexture, toneMapped: false}));
        marker.name = 'CameraTrackLookAtPoint';
        marker.userData.exceptAO = true;
        marker.visible = false;
        return marker;
    }

    #createGizmo() {
        const surface = /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface;
        const gizmo = this.#gizmo = /** @type {UCameraTrackModeGizmo} */ (new TransformControls(this.#app.getCamera(), surface));
        gizmo.name = 'CameraTrackPointGizmo';
        this.#gizmoTarget.name = 'CameraTrackPointTarget';
        gizmo.setMode('translate');
        gizmo.setSpace('world');
        gizmo.setSize(0.9);
        // 포인터 캡처·취소는 트랙 편집기가 소유하여 점 드래그와 기즈모가 동시에 움직이지 않게 합니다.
        surface.removeEventListener('pointerdown', gizmo._onPointerDown);
        surface.removeEventListener('pointermove', gizmo._onPointerHover);
        surface.removeEventListener('pointermove', gizmo._onPointerMove);
        surface.removeEventListener('pointerup', gizmo._onPointerUp);
        // 첫 점 이동으로 트랙 그룹의 원점이 바뀌어도 기즈모의 드래그 기준 부모는 고정합니다.
        // UScene.add()는 한 객체만 받으므로 대상과 기즈모를 각각 등록합니다.
        const scene = this.#app.getSceneComment();
        scene.add(this.#gizmoTarget);
        scene.add(gizmo);
        const onObjectChange = () => {
            const gesture = this.#gesture;
            if (this._disposed || !gesture?.gizmo) return;
            this.#moveEditPoint(gesture.point, this.#gizmoTarget.position);
        };
        gizmo.addEventListener('objectChange', onObjectChange);
        this.#listeners.push(() => gizmo.removeEventListener('objectChange', onObjectChange));
    }

    #syncGizmo() {
        const gizmo = this.#gizmo;
        if (!gizmo) return;
        const camera = this.#app.getCamera();
        if (gizmo.camera !== camera) {
            this.#cancelGesture();
            gizmo.camera = camera;
        }
        const point = this.#trackingPointSelected ? this.#editableTrackingPoint() : this.#points[this.#selectedIndex];
        const visible = !this._disposed && this.#tool === 'edit' && !this.#preview && !this.#trackingPointPicking && Boolean(point);
        gizmo.enabled = visible;
        if (!visible) {
            gizmo.detach();
            return;
        }
        if (!gizmo.dragging) this.#gizmoTarget.position.copy(/** @type {import('three').Vector3} */ (point));
        if (gizmo.object !== this.#gizmoTarget) gizmo.attach(this.#gizmoTarget);
        gizmo.updateMatrixWorld(true);
    }

    /**
     * 브라우저 포인터 위치를 기즈모에 전달할 정규화 좌표로 바꿉니다.
     *
     * @param {PointerEvent} event 편집 영역의 포인터 이벤트
     * @param {number} [button] 기즈모에 전달할 버튼 값이며 생략하면 이벤트의 버튼 값
     * @returns {{x: number, y: number, button: number} | null} 렌더 캔버스 기준 정규화 좌표와 버튼 번호 또는 캔버스 크기가 없을 때 null
     */
    #gizmoPointer(event, button = event.button) {
        const normalized = this.#normalized(event);
        return normalized ? {x: normalized.normalizedX, y: normalized.normalizedY, button} : null;
    }

    /**
     * 편집 영역의 포인터 캡처, 단축키 및 창 포커스 상실을 트랙 편집에 연결합니다.
     */
    #bindInput() {
        const surface = /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface;
        surface.tabIndex = 0;
        /** @type {UCameraTrackModeListener} */
        const listen = (element, name, callback, options) => {
            element.addEventListener(name, /** @type {EventListener} */ (callback), options);
            this.#listeners.push(() => element.removeEventListener(name, /** @type {EventListener} */ (callback), options));
        };
        listen(surface, 'pointerdown', event => this.#pointerDown(event));
        listen(surface, 'pointermove', event => this.#pointerMove(event));
        listen(surface, 'pointerup', event => this.#pointerUp(event));
        listen(surface, 'pointercancel', () => this.#cancelGesture());
        listen(surface, 'lostpointercapture', () => this.#cancelGesture());
        listen(surface, 'contextmenu', event => event.preventDefault());
        this.#bindSceneInput(listen);
        listen(surface.getRootNode(), 'keydown', event => {
            if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.isComposing || event.key.toLowerCase() !== 'z') return;
            if ((/** @type {Element | null} */ (event.target))?.matches?.('input, textarea, select') ||
                (/** @type {HTMLElement | null} */ (event.target))?.isContentEditable) return;
            if (!this.#undoTrackEdit()) return;
            event.preventDefault();
            event.stopPropagation();
        }, {capture: true});
        listen(surface, 'keydown', event => {
            if (!['Enter', 'Escape', 'Delete', 'Backspace'].includes(event.key)) return;
            event.preventDefault();
            event.stopPropagation();
            if (event.key === 'Enter') this.#action('finish');
            else if (event.key === 'Escape') this.#action(this.#preview ? 'preview' : this.#tool === 'insert' ? 'edit' : 'navigate');
            else this.#action('delete');
        });
        // 탭으로 돌아온 시점의 긴 시간 차이로 트랙 끝까지 건너뛰지 않도록 재생 시계를 초기화합니다.
        listen(surface.ownerDocument, 'visibilitychange', () => { this.#lastTime = null; });
        listen(/** @type {Window} */ (surface.ownerDocument.defaultView), 'blur', () => {
            this.#cancelGesture();
            this.#lastTime = null;
        });
    }

    /**
     * 렌더 캔버스(render canvas)에서 그리기 클릭과 편집 대상의 드래그 시작을 감지합니다. <br>
     * 그리기 중 포인터가 한 번이라도 움직이면 시작 위치로 돌아왔더라도 클릭 후보를 폐기합니다.
     *
     * @param {UCameraTrackModeListener} listen 리스너 등록과 해제를 함께 관리하는 함수
     */
    #bindSceneInput(listen) {
        const container = this.#app.getContainer();
        const inputDocument = container.ownerDocument;
        const capture = {capture: true};
        /** @param {Event} event 캔버스 경로를 확인할 입력 이벤트 */
        const isCanvasEvent = event => event.composedPath().includes(this.#app.getCanvas());
        /**
         * @param {PointerEvent} event 화면 좌표를 확인할 포인터 이벤트
         * @param {{x: number, y: number}} gesture 포인터를 누른 화면 좌표
         */
        const hasMoved = (event, gesture) => event.clientX !== gesture.x || event.clientY !== gesture.y;
        listen(container, 'pointerdown', event => {
            if (!isCanvasEvent(event)) return;
            if (this.#isEditing()) {
                if (event.isPrimary) this.#pointerDown(event);
                return;
            }
            if (!this.#isDrawing()) return;
            if (this.#drawGesture && this.#drawGesture.pointerId !== event.pointerId) {
                this.#drawGesture = null;
                return;
            }
            if (event.button !== 0 || !event.isPrimary) return;
            this.#drawGesture = {pointerId: event.pointerId, x: event.clientX, y: event.clientY, dragged: false};
        }, capture);
        listen(container, 'pointermove', event => {
            if (!event.buttons && this.#isEditing() && isCanvasEvent(event)) this.#pointerMove(event);
        }, capture);
        listen(inputDocument, 'pointermove', event => {
            const gesture = this.#drawGesture;
            if (gesture?.pointerId === event.pointerId && hasMoved(event, gesture)) gesture.dragged = true;
        }, capture);
        listen(inputDocument, 'pointerup', event => {
            const gesture = this.#drawGesture;
            if (gesture?.pointerId !== event.pointerId) return;
            this.#drawGesture = null;
            if (!this.#isDrawing()) return;
            const canvas = this.#app.getCanvas();
            if ((/** @type {Document | ShadowRoot} */ (canvas.getRootNode())).elementFromPoint(event.clientX, event.clientY) !== canvas) return;
            (/** @type {UCameraTrackModeViewHandle} */ (this.#view))._focusSceneInput();
            if (!gesture.dragged && !hasMoved(event, gesture)) this.#addDrawPoint(event);
        }, capture);
        /** @param {PointerEvent} event 취소되거나 캡처를 잃은 포인터의 이벤트 */
        const cancel = event => {
            if (this.#drawGesture?.pointerId === event.pointerId) this.#drawGesture = null;
        };
        listen(inputDocument, 'pointercancel', cancel, capture);
        listen(inputDocument, 'lostpointercapture', cancel, capture);
        /** @param {MouseEvent} event 캔버스의 클릭이나 더블클릭 이벤트 */
        const stopSceneClick = event => {
            if (!isCanvasEvent(event)) return;
            if (this.#isEditing()) (/** @type {UCameraTrackModeViewHandle} */ (this.#view))._focusSceneInput();
            else if (!this.#isDrawing()) return;
            event.stopPropagation();
        };
        listen(container, 'click', stopSceneClick, capture);
        listen(container, 'dblclick', stopSceneClick, capture);
    }

    #isDrawing() {
        return this.#tool === 'draw' && !this.#preview && !this.#trackingPointPicking;
    }

    #isEditing() {
        return this.#tool === 'edit' && !this.#preview && !this.#trackingPointPicking;
    }

    /**
     * 도구와 제스처 상태에 맞춰 터치 입력 설정과 카메라 컨트롤의 활성 상태를 동기화합니다. <br>
     * 편집 제스처나 시선 지점 지정이 끝나면 현재 도구에 맞춰 기존 컨트롤을 복원합니다.
     */
    #syncSceneInput() {
        if (this._disposed) return;
        this.#view?._setEditCanvas(this.#isEditing() ? this.#app.getCanvas() : null);
        const allowNavigation = !this.#preview && this.#tool !== 'insert' && !this.#trackingPointPicking && !this.#gesture?.point;
        if (this.#navigationAllowed === allowNavigation) return;
        this.#navigationAllowed = allowNavigation;
        this.#setControls(allowNavigation);
    }

    /**
     * 모드 시작 전에 기록한 카메라 컨트롤을 일시 중단하거나 기존 상태로 복원합니다.
     *
     * @param {boolean} allowNavigation 원래 컨트롤 입력을 허용할지 여부
     */
    #setControls(allowNavigation) {
        for (const [control, enabled] of this.#controls) {
            // 비행 컨트롤은 별도 타이머가 enabled와 무관하게 고도를 보정하므로 타이머도 중단합니다.
            if (!allowNavigation && control._updateId != null && typeof control.deactive === 'function') {
                control.deactive();
                this.#suspendedControls.add(control);
            } else if (allowNavigation && this.#suspendedControls.delete(control) && enabled) {
                (/** @type {UCameraTrackModeControl & {active: () => void}} */ (control)).active();
            }
            control.enabled = allowNavigation ? enabled : false;
        }
    }

    #stopMotion() {
        this.#app.stopFly();
        // 컨트롤 자체의 비행 tween은 enabled=false 상태에서도 카메라를 갱신할 수 있습니다.
        for (const control of this.#controls.keys()) control.stopFly?.();
    }

    /**
     * 앱이 검증한 이동 속도를 적용하고 속도 기준으로 전환합니다.
     *
     * @param {number} speed 이동 속도(m/s)
     */
    _setSpeed(speed) {
        if (this.#timingMode === 'speed' && this.#speed === speed) return;
        const profile = this.#buildMotionProfile(speed);
        this.#timingMode = 'speed';
        this.#speed = speed;
        this.#syncTiming(profile);
        this.#lastTime = null;
        if (this.#distance <= 1e-6) this.#playing = false;
        this.#notify();
    }

    /**
     * 속도 기준의 기본 순항 속도 또는 시간 기준의 평균 속도를 반환합니다.
     *
     * @returns {number} m/s 단위 속도
     */
    _getSpeed() {
        return this.#timingMode === 'duration' && this.#motionProfile
            ? this.#distance / this.#motionProfile.duration : this.#speed;
    }

    /**
     * 앱이 검증한 시간을 적용하고 시간 기준으로 전환합니다.
     *
     * @param {number} seconds 기본 이동 시간(초)
     */
    _setDuration(seconds) {
        if (this.#timingMode === 'duration' && this.#duration === seconds) return;
        const profile = this.#buildMotionProfile(this.#distance / seconds);
        this.#timingMode = 'duration';
        this.#duration = seconds;
        this.#syncTiming(profile);
        this.#lastTime = null;
        this.#notify();
    }

    /**
     * 전체 재생 시간을 반환합니다.
     *
     * @returns {number} 초 단위 재생 시간
     */
    _getDuration() { return this.#motionProfile?.duration ?? this.#duration; }

    /**
     * 지정한 축의 카메라 오프셋을 현재 재생 위치에 적용합니다.
     *
     * @param {U3dAppCameraTrackOffsetOptions} options 변경할 위치 또는 회전 오프셋
     */
    _setOffset(options) {
        const {position, rotation, positionSpace} = UCameraTrackMode.#record(options, '카메라 오프셋');
        const nextPosition = position === undefined ? this.#positionOffset
            : UCameraTrackMode.#readOffset(position, '위치 오프셋', this.#positionOffset);
        const nextRotation = rotation === undefined ? this.#rotationOffset
            : UCameraTrackMode.#readOffset(rotation, '회전 오프셋', this.#rotationOffset);
        const nextSpace = positionSpace === undefined ? this.#positionOffsetSpace : UCameraTrackMode.#readPositionOffsetSpace(positionSpace);
        this.#positionOffsetSpace = nextSpace;
        this.#setOffsetValues(nextPosition, nextRotation);
        this.#updateCamera();
        if (this.#preview) this.#applyCamera();
        this.#notify();
    }

    /** @returns {U3dAppCameraTrackOffset} 위치와 회전 오프셋의 독립 복사본 */
    _getOffset() {
        const {x: px, y: py, z: pz} = this.#positionOffset;
        const {x: rx, y: ry, z: rz} = this.#rotationOffset;
        return {position: {x: px, y: py, z: pz}, rotation: {x: rx, y: ry, z: rz}};
    }

    /**
     * @param {import('three').Vector3Like} position 선택한 기준 축의 이동량
     * @param {import('three').Vector3Like} rotation 카메라 로컬 XYZ 각도(도)
     */
    #setOffsetValues(position, rotation) {
        this.#positionOffset.copy(position);
        this.#rotationOffset.copy(rotation);
        this.#offsetRotation.setFromEuler(new THREE.Euler(
            THREE.MathUtils.degToRad(rotation.x % 360),
            THREE.MathUtils.degToRad(rotation.y % 360),
            THREE.MathUtils.degToRad(rotation.z % 360),
            'XYZ'
        ));
    }

    /**
     * 재생 기준에 맞춰 이동 시간과 평균 속도를 함께 갱신합니다.
     *
     * @param {UCameraTrackModeMotionProfile | null} profile 적용할 이동 일정이며 구간 설정이 없으면 null
     */
    #syncTiming(profile) {
        if (this.#timingMode === 'speed') this.#duration = this.#distance / this.#speed;
        else this.#speed = this.#distance / this.#duration;
        this.#replaceMotionProfile(profile);
    }

    /**
     * 트랙 점과 구간 설정을 기준으로 이동 일정을 계산합니다.
     *
     * @param {number} speed 기본 순항 속도(m/s)
     * @param {Array<number | null>} [segmentSpeeds] 구간별 속도(m/s)이며 null은 기본 순항 속도 사용
     * @param {Array<number>} [pointStops] 점별 정차 시간(초)
     * @returns {UCameraTrackModeMotionProfile | null} 구간 이동과 정차 일정이며 별도 일정이 필요 없으면 null
     */
    #buildMotionProfile(speed, segmentSpeeds = this.#segmentSpeeds, pointStops = this.#pointStops) {
        return INTERNAL.buildMotionProfile(this.#pointProgresses, progress => this.#distanceAtProgress(progress),
            segmentSpeeds, pointStops, speed);
    }

    /**
     * 현재 진행률과 정차 경과를 보존하면서 이동 일정을 교체합니다.
     *
     * @param {UCameraTrackModeMotionProfile | null} profile 교체할 이동 일정이며 별도 일정이 필요 없으면 null
     */
    #replaceMotionProfile(profile) {
        const previous = this.#motionProfile;
        const direction = this.#playbackDirection;
        const wasFinished = this.#preview && previous
            && (direction === 1 ? this.#motionElapsed >= previous.duration : this.#motionElapsed <= 0);
        const stopElapsed = previous ? INTERNAL.sampleMotionProfile(previous, this.#motionElapsed,
            distance => this.#progressAtDistance(distance), direction).stopElapsed : 0;
        this.#motionProfile = profile;
        if (!profile) this.#motionElapsed = 0;
        else if (wasFinished) this.#motionElapsed = direction === 1 ? profile.duration : 0;
        else this.#motionElapsed = INTERNAL.motionProfileTimeAtProgress(profile, this.#progress,
            progress => this.#distanceAtProgress(progress), stopElapsed, direction);
    }

    /**
     * 선택한 구간의 순항 속도를 수정합니다.
     *
     * @param {number} index 구간 인덱스
     * @param {number | null} speed 구간 순항 속도(m/s)이며 null은 기본 순항 속도 사용
     */
    #setSegmentSpeed(index, speed) {
        if (this.#preview || !Number.isInteger(index) || index < 0 || index >= this.#segmentSpeeds.length
            || (speed !== null && (!Number.isFinite(speed) || speed <= 0)) || this.#segmentSpeeds[index] === speed) return;
        const next = this.#segmentSpeeds.slice();
        next[index] = speed;
        this.#editMotionSettings(next, this.#pointStops);
    }

    /**
     * 선택한 점의 정차 시간을 수정합니다.
     *
     * @param {number} index 점 인덱스
     * @param {number} seconds 정차 시간(초)
     */
    #setPointStop(index, seconds) {
        if (this.#preview || !Number.isInteger(index) || index < 0 || index >= this.#pointStops.length
            || !Number.isFinite(seconds) || seconds < 0 || this.#pointStops[index] === seconds) return;
        const next = this.#pointStops.slice();
        next[index] = seconds;
        this.#editMotionSettings(this.#segmentSpeeds, next);
    }

    /**
     * 일정을 다시 계산할 수 있을 때만 구간 속도와 정차 시간을 적용합니다.
     *
     * @param {Array<number | null>} segmentSpeeds 구간별 순항 속도(m/s)이며 null은 기본 순항 속도 사용
     * @param {Array<number>} pointStops 점별 정차 시간(초)
     */
    #editMotionSettings(segmentSpeeds, pointStops) {
        let profile;
        try { profile = this.#buildMotionProfile(this.#speed, segmentSpeeds, pointStops); }
        catch (error) {
            if (!(error instanceof RangeError)) throw error;
            this.#message = error.message;
            this.#notify();
            return;
        }
        this.#recordTrackUndo();
        this.#segmentSpeeds = segmentSpeeds;
        this.#pointStops = pointStops;
        this.#message = '';
        this.#replaceMotionProfile(profile);
        this.#notify();
    }

    /**
     * 현재 트랙의 진행률(progress)에 해당하는 월드 위치를 구합니다.
     *
     * @param {number} progress 0 이상 1 이하의 경로 길이 비율
     * @returns {import('three').Vector3} 진행률에 해당하는 월드 좌표(EPSG:3857)
     */
    #samplePoint(progress) {
        return UCameraTrackMode.#pointOnPath(/** @type {import('three').Curve<import('three').Vector3>} */ (this.#curve), this.#group.position, progress);
    }

    /**
     * 곡선 경로의 호 길이(arc length)에 따라 위치를 샘플링합니다. <br>
     * CurvePath의 getPoint는 구간별 길이를 직접 반영하며, 단일 곡선에는 getPointAt을 사용합니다.
     *
     * @param {import('three').Curve<import('three').Vector3>} curve 시작점 기준 상대 좌표로 구성한 3D 경로
     * @param {import('three').Vector3} origin 경로 시작점의 월드 좌표(EPSG:3857)
     * @param {number} progress 0 이상 1 이하의 경로 길이 비율
     * @returns {import('three').Vector3} 진행률에 해당하는 월드 위치
     */
    static #pointOnPath(curve, origin, progress) {
        const point = curve instanceof THREE.CurvePath ? curve.getPoint(progress) : curve.getPointAt(progress);
        return point.add(origin);
    }

    /**
     * 첫 점을 원점으로 삼아 트랙의 상대 경로와 실제 누적 거리 표본을 구성합니다. <br>
     * 경로 계산을 상태 변경과 분리하여 JSON 검증 실패 시 편집 중인 트랙을 보존합니다.
     *
     * @param {Array<import('three').Vector3>} points 월드 좌표(EPSG:3857)의 트랙 점
     * @param {boolean} smooth 곡선 보간 여부
     * @param {function(import('three').Vector3Like, import('three').Vector3Like): number} distanceBetweenMeters 실제 거리(m) 계산 함수
     * @returns {UCameraTrackModePath} 렌더 자원이나 앱 상태를 변경하지 않고 계산한 경로
     */
    static #makePath(points, smooth, distanceBetweenMeters) {
        const origin = points[0] ?? new THREE.Vector3();
        const local = points.map(point => point.clone().sub(origin));
        /** @param {import('three').Vector3Like} point 렌더링 좌표 검사 대상 */
        const renderable = point => /** @type {const} */ (['x', 'y', 'z']).every(axis => Number.isFinite(Math.fround(point[axis])));
        if (!local.every(renderable)) throw new RangeError('트랙 좌표가 렌더링 가능한 수치 범위를 벗어났습니다.');
        /** @type {Array<number>} */
        const curvePointIndices = [];
        const distinct = local.filter((point, i) => {
            if (i && point.distanceToSquared(local[i - 1]) <= 1e-8) return false;
            curvePointIndices.push(i);
            return true;
        });
        /** @type {UCameraTrackModePath['curve']} */
        let curve = null;
        if (distinct.length >= 2) {
            if (smooth && distinct.length > 2) curve = new THREE.CatmullRomCurve3(distinct, false, 'centripetal');
            else {
                curve = new THREE.CurvePath();
                for (let i = 1; i < distinct.length; i++) curve.add(new THREE.LineCurve3(distinct[i - 1], distinct[i]));
            }
        }
        const length = curve?.getLength() ?? 0;
        if (!Number.isFinite(length)) throw new RangeError('트랙 길이가 수치 범위를 벗어났습니다.');
        /** @type {UCameraTrackModePath} */
        const path = {points, origin, local, curve, curvePointIndices, pointProgresses: points.map(() => 0),
            length, distance: 0, distanceSamples: []};
        if (!curve || length <= 1e-6) return path;
        path.pointProgresses = UCameraTrackMode.#controlPointProgresses(curve, curvePointIndices, points.length, length);
        const divisions = Math.min(2048, Math.max(64, distinct.length * 32));
        /** @type {Set<number>} */
        const fractions = new Set();
        for (let i = 0; i <= divisions; i++) fractions.add(i / divisions);
        // 직선 트랙의 꺾임을 반드시 포함하여 표본 구간이 코너를 가로질러 거리를 줄이지 않게 합니다.
        if (curve instanceof THREE.CurvePath) {
            for (const segmentLength of curve.getCurveLengths()) fractions.add(segmentLength / length);
        }
        /** @type {import('three').Vector3 | null} */
        let previous = null;
        for (const progress of [...fractions].sort((a, b) => a - b)) {
            const point = UCameraTrackMode.#pointOnPath(curve, origin, progress);
            if (!/** @type {const} */ (['x', 'y', 'z']).every(axis => Number.isFinite(point[axis])) || !renderable(point.clone().sub(origin))) {
                throw new RangeError('트랙 보간 좌표가 수치 범위를 벗어났습니다.');
            }
            const distance = previous ? distanceBetweenMeters(previous, point) : 0;
            if (!Number.isFinite(distance) || distance < 0 || !Number.isFinite(path.distance + distance)) {
                throw new RangeError('트랙의 실제 거리를 계산할 수 없습니다.');
            }
            path.distance += distance;
            path.distanceSamples.push({progress, distance: path.distance});
            previous = point;
        }
        return path;
    }

    /**
     * 보간 경로에서 원본 점마다 대응하는 호 길이 진행률을 계산합니다.
     *
     * @param {NonNullable<UCameraTrackModePath['curve']>} curve 서로 다른 점으로 구성한 보간 경로
     * @param {Array<number>} indices 보간에 사용한 원본 점 인덱스
     * @param {number} count 중복을 포함한 원본 점 개수
     * @param {number} length 경로의 전체 호 길이
     * @returns {Array<number>} 원본 점 순서의 진행률
     */
    static #controlPointProgresses(curve, indices, count, length) {
        const isPolyline = curve instanceof THREE.CurvePath;
        const lengths = isPolyline ? curve.getCurveLengths() : curve.getLengths();
        let controlIndex = 0;
        return Array.from({length: count}, (_, pointIndex) => {
            if (indices[controlIndex + 1] === pointIndex) controlIndex++;
            if (isPolyline) return (lengths[controlIndex - 1] ?? 0) / length;
            // getUtoTmapping이 쓰는 동일한 호 길이 표를 역방향으로 읽습니다.
            const sample = controlIndex * (lengths.length - 1) / (indices.length - 1);
            const lower = Math.floor(sample);
            const upper = Math.min(lengths.length - 1, lower + 1);
            return THREE.MathUtils.lerp(lengths[lower], lengths[upper], sample - lower) / length;
        });
    }

    /**
     * 프로토타입과 속성 기술자를 검증해 일반 JSON 객체의 열거 가능한 값을 반환합니다.
     *
     * @param {unknown} value 검증할 객체
     * @param {string} name 오류 메시지에 표시할 객체 이름
     * @returns {Record<string, unknown>} 열거 가능한 값 속성으로 만든 일반 객체
     */
    static #record(value, name) {
        if (value === null || typeof value !== 'object' || Array.isArray(value)
            || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) {
            throw new TypeError(`${name}은 일반 JSON 객체여야 합니다.`);
        }
        const entries = Object.entries(Object.getOwnPropertyDescriptors(value));
        if (Object.getOwnPropertySymbols(value).length || entries.some(([, descriptor]) => !('value' in descriptor))
            || entries.some(([key, descriptor]) => key === 'toJSON' && typeof descriptor.value === 'function')) {
            throw new TypeError(`${name}에는 접근자·toJSON 함수·Symbol 속성을 저장할 수 없습니다.`);
        }
        return Object.fromEntries(entries.filter(([, descriptor]) => descriptor.enumerable).map(([key, descriptor]) => [key, descriptor.value]));
    }

    /**
     * @param {unknown} value 검증할 위치 또는 회전 오프셋
     * @param {string} name 오류 메시지에 표시할 오프셋 이름
     * @param {import('three').Vector3Like} [current] 생략된 축에 유지할 값. 없으면 모든 축이 필요함
     * @returns {import('three').Vector3Like}
     */
    static #readOffset(value, name, current) {
        const record = UCameraTrackMode.#record(value, name);
        /** @param {'x' | 'y' | 'z'} axis 검증할 좌표 축 */
        const read = axis => {
            const component = record[axis];
            if (component === undefined && current) return current[axis];
            if (typeof component !== 'number') throw new TypeError(`${name}의 ${axis.toUpperCase()} 값은 숫자여야 합니다.`);
            if (!Number.isFinite(component)) throw new RangeError(`${name}의 ${axis.toUpperCase()} 값은 유한수여야 합니다.`);
            return component;
        };
        return {x: read('x'), y: read('y'), z: read('z')};
    }

    /** @param {unknown} value 위치 오프셋의 기준 */
    static #readPositionOffsetSpace(value) {
        if (value !== 'local' && value !== 'world') throw new RangeError('위치 오프셋 기준은 local 또는 world여야 합니다.');
        return value;
    }

    /**
     * 배열의 각 슬롯이 실제 값 속성인지 검증합니다.
     *
     * @param {unknown} value 검증할 배열
     * @param {string} name 오류 메시지에 표시할 배열 이름
     * @returns {Array<unknown>} 검증한 배열의 값 목록
     */
    static #array(value, name) {
        if (!Array.isArray(value)) throw new TypeError(`${name}은 배열이어야 합니다.`);
        const descriptors = /** @type {Record<string, PropertyDescriptor>} */ (Object.getOwnPropertyDescriptors(value));
        /** @param {string} key 배열 속성 이름 */
        const indexed = key => key === 'length' || String(Number(key)) === key && Number.isInteger(Number(key)) && Number(key) >= 0 && Number(key) < value.length;
        if (![Array.prototype, null].includes(Object.getPrototypeOf(value)) || Object.getOwnPropertySymbols(value).length
            || Object.entries(descriptors).some(([key, descriptor]) => !indexed(key) || !('value' in descriptor))) {
            throw new TypeError(`${name}에는 일반 배열의 값만 저장할 수 있습니다.`);
        }
        const values = [];
        for (let i = 0; i < value.length; i++) {
            if (!descriptors[i] || !('value' in descriptors[i])) throw new TypeError(`${name}에는 빈 슬롯이나 접근자를 저장할 수 없습니다.`);
            values.push(descriptors[i].value);
        }
        return values;
    }

    /**
     * 순환 참조와 유효하지 않은 값·속성을 검사하고 JSON 호환 값을 복사합니다.
     *
     * @param {unknown} value 검증하고 복사할 값
     * @param {Set<object>} [parents] 현재 재귀 호출의 부모 객체 목록
     * @returns {unknown} 검증한 JSON 호환 값의 복사본
     */
    static #copyJson(value, parents = new Set()) {
        if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
        if (typeof value === 'number' && Number.isFinite(value)) return value;
        if (typeof value !== 'object' || parents.has(value)) throw new TypeError('이벤트 data에는 순환 참조 없이 JSON으로 표현할 수 있는 값만 저장할 수 있습니다.');
        parents.add(value);
        try {
            if (Array.isArray(value)) return UCameraTrackMode.#array(value, '이벤트 data 배열').map(item => UCameraTrackMode.#copyJson(item, parents));
            return Object.fromEntries(Object.entries(UCameraTrackMode.#record(value, '이벤트 data')).map(([key, item]) => [key, UCameraTrackMode.#copyJson(item, parents)]));
        } finally {
            parents.delete(value);
        }
    }

    /**
     * 파일과 객체를 검증하고 앱을 변경하기 전에 곡선·실제 거리 계산까지 준비합니다.
     *
     * @param {unknown} value JSON 문자열 또는 저장 객체
     * @param {function(import('three').Vector3Like, import('three').Vector3Like): number} distanceBetweenMeters 실제 거리(m) 계산 함수
     * @returns {UCameraTrackModeTrackImport} 깊은 복사와 경로 계산을 마친 가져오기 자료
     */
    static _prepareTrack(value, distanceBetweenMeters) {
        const source = UCameraTrackMode.#record(typeof value === 'string' ? JSON.parse(value) : value, '카메라 트랙');
        if (source.type !== 'shooting-track') throw new TypeError('카메라 트랙 JSON의 type이 올바르지 않습니다.');
        if (source.version !== 1 && source.version !== 2 && source.version !== 3 && source.version !== 4 && source.version !== 5) {
            throw new RangeError('지원하지 않는 카메라 트랙 JSON 버전입니다.');
        }
        if (source.coordinateSystem !== 'EPSG:3857') throw new RangeError('카메라 트랙의 좌표계는 EPSG:3857이어야 합니다.');
        /**
         * 입력이 유한한 수치인지 검증합니다.
         *
         * @param {unknown} number 검증할 값
         * @param {string} name 오류 메시지에 표시할 값의 이름
         * @returns {number} 검증한 유한수
         */
        const finite = (number, name) => {
            if (typeof number !== 'number') throw new TypeError(`${name}은 숫자여야 합니다.`);
            if (!Number.isFinite(number)) throw new RangeError(`${name}은 유한수여야 합니다.`);
            return number;
        };
        const points = UCameraTrackMode.#array(source.points, '트랙 점').map(value => {
            const point = UCameraTrackMode.#record(value, '트랙 점');
            return {x: finite(point.x, 'X 좌표'), y: finite(point.y, 'Y 좌표'), z: finite(point.z, 'Z 좌표')};
        });
        const settings = UCameraTrackMode.#record(source.playback, '재생 설정');
        if (!/** @type {Array<unknown>} */ (['speed', 'duration']).includes(settings.timingMode)) throw new TypeError('재생 기준은 speed 또는 duration이어야 합니다.');
        if (typeof settings.loop !== 'boolean' || typeof source.smooth !== 'boolean') throw new TypeError('반복·곡선 설정은 boolean이어야 합니다.');
        const key = settings.timingMode === 'speed' ? 'speed' : 'duration';
        const rate = finite(settings[key], key);
        if (rate <= 0) throw new RangeError('속도 또는 재생 시간은 양수여야 합니다.');
        if (source.version === 1 && (settings.segmentSpeeds !== undefined || settings.pointStops !== undefined)) {
            throw new RangeError('구간 속도와 정차 설정에는 카메라 트랙 버전 2 이상이 필요합니다.');
        }
        const segmentCount = Math.max(0, points.length - 1);
        const segmentSpeeds = settings.segmentSpeeds === undefined ? Array(segmentCount).fill(null)
            : UCameraTrackMode.#array(settings.segmentSpeeds, '구간 속도').map(value => {
                if (value === null) return null;
                const speed = finite(value, '구간 속도');
                if (speed <= 0) throw new RangeError('구간 속도는 양수여야 합니다.');
                return speed;
            });
        const pointStops = settings.pointStops === undefined ? Array(points.length).fill(0)
            : UCameraTrackMode.#array(settings.pointStops, '포인트 정차 시간').map(value => {
                const seconds = finite(value, '정차 시간');
                if (seconds < 0) throw new RangeError('정차 시간은 0 이상이어야 합니다.');
                return seconds;
            });
        if (segmentSpeeds.length !== segmentCount || pointStops.length !== points.length) {
            throw new RangeError('구간 속도와 정차 설정의 개수는 트랙 포인트와 일치해야 합니다.');
        }
        const ids = new Set();
        const events = UCameraTrackMode.#array(source.events, '트랙 이벤트').map(value => {
            const event = UCameraTrackMode.#record(value, '트랙 이벤트');
            if (typeof event.id !== 'string' || !event.id.trim()) throw new TypeError('이벤트 id는 비어 있지 않은 문자열이어야 합니다.');
            if (ids.has(event.id)) throw new RangeError(`중복된 이벤트 id입니다: ${event.id}`);
            ids.add(event.id);
            const progress = finite(event.progress, '이벤트 진행률');
            if (progress < 0 || progress > 1) throw new RangeError('이벤트 진행률은 0 이상 1 이하이어야 합니다.');
            /** @type {U3dAppCameraTrackEvent} */
            const record = {id: event.id, progress};
            if (event.data !== undefined) record.data = UCameraTrackMode.#copyJson(event.data);
            return record;
        });
        /** @type {U3dAppCameraTrack} */
        const track = {type: 'shooting-track', version: source.version, coordinateSystem: 'EPSG:3857', points,
            playback: {...(key === 'speed' ? {timingMode: 'speed', speed: rate} : {timingMode: 'duration', duration: rate}), loop: settings.loop},
            height: finite(source.height, '추가 높이'), smooth: source.smooth, events};
        if (source.pointSize !== undefined) {
            const size = finite(source.pointSize, '포인트 크기');
            if (!Number.isInteger(size) || size < 10 || size > 200) throw new RangeError('포인트 크기는 10~200%의 정수여야 합니다.');
            track.pointSize = size;
        }
        if (source.pointRadius !== undefined) {
            const radius = finite(source.pointRadius, '트랙 점 기본 반경');
            if (radius < 0.25 || radius > 12) throw new RangeError('트랙 점 기본 반경은 0.25~12여야 합니다.');
            track.pointRadius = radius;
        }
        if (source.lookAtBlendPercent !== undefined) {
            if (track.version < 5) throw new RangeError('시선 전환 길이를 저장하려면 카메라 트랙 버전 5 이상이 필요합니다.');
            const percent = finite(source.lookAtBlendPercent, '시선 전환 길이');
            if (!Number.isInteger(percent) || percent < MIN_LOOK_AT_BLEND_PERCENT || percent > MAX_LOOK_AT_BLEND_PERCENT) {
                throw new RangeError(`시선 전환 길이는 ${MIN_LOOK_AT_BLEND_PERCENT}~${MAX_LOOK_AT_BLEND_PERCENT}%의 정수여야 합니다.`);
            }
            track.lookAtBlendPercent = percent;
        }
        if (settings.segmentSpeeds !== undefined) track.playback.segmentSpeeds = segmentSpeeds;
        if (settings.pointStops !== undefined) track.playback.pointStops = pointStops;
        if (source.trackingPoint !== undefined) {
            const {x, y, z} = UCameraTrackMode.#record(source.trackingPoint, '고정 시선 지점');
            track.trackingPoint = {x: finite(x, '시선 X 좌표'), y: finite(y, '시선 Y 좌표'), z: finite(z, '시선 Z 좌표')};
        }
        if (source.lookAtKeyframes !== undefined) {
            const {version} = track;
            if (version < 3) throw new RangeError('시선 키프레임에는 카메라 트랙 버전 3 이상이 필요합니다.');
            const positions = new Set();
            track.lookAtKeyframes = UCameraTrackMode.#array(source.lookAtKeyframes, '시선 키프레임').map(value => {
                const keyframe = UCameraTrackMode.#record(value, '시선 키프레임');
                const progress = finite(keyframe.progress, '시선 키프레임 진행률');
                if (progress < 0 || progress > 1) throw new RangeError('시선 키프레임 진행률은 0 이상 1 이하이어야 합니다.');
                if (positions.has(progress)) throw new RangeError('같은 진행률에 시선 키프레임을 두 번 지정할 수 없습니다.');
                positions.add(progress);
                const {x, y, z} = UCameraTrackMode.#record(keyframe.target, '시선 키프레임 좌표');
                /** @type {U3dAppCameraTrackLookAtKeyframe} */
                const entry = {progress, target: {x: finite(x, '시선 X 좌표'), y: finite(y, '시선 Y 좌표'), z: finite(z, '시선 Z 좌표')}};
                if (keyframe.endProgress !== undefined) {
                    if (version < 5) throw new RangeError('시선 구간에는 카메라 트랙 버전 5 이상이 필요합니다.');
                    const endProgress = finite(keyframe.endProgress, '시선 종료 진행률');
                    if (endProgress <= progress || endProgress > 1) {
                        throw new RangeError('시선 종료 진행률은 시작 진행률보다 크고 1 이하여야 합니다.');
                    }
                    entry.endProgress = endProgress;
                }
                return entry;
            }).sort((a, b) => a.progress - b.progress);
        }
        if (source.positionOffset !== undefined || source.rotationOffset !== undefined) {
            if (source.version < 3) throw new RangeError('카메라 오프셋에는 카메라 트랙 버전 3 이상이 필요합니다.');
            if (source.positionOffset !== undefined) track.positionOffset = UCameraTrackMode.#readOffset(source.positionOffset, '위치 오프셋');
            if (source.rotationOffset !== undefined) track.rotationOffset = UCameraTrackMode.#readOffset(source.rotationOffset, '회전 오프셋');
        }
        if (track.version >= 4) track.positionOffsetSpace = UCameraTrackMode.#readPositionOffsetSpace(source.positionOffsetSpace);
        else if (source.positionOffsetSpace !== undefined) throw new RangeError('위치 오프셋 기준을 저장하려면 카메라 트랙 버전 4 이상이 필요합니다.');
        const path = UCameraTrackMode.#makePath(points.map(point => new THREE.Vector3(point.x, point.y, point.z)), track.smooth, distanceBetweenMeters);
        const speed = key === 'speed' ? rate : path.distance / rate;
        const motionProfile = INTERNAL.buildMotionProfile(path.pointProgresses,
            progress => UCameraTrackMode.#distanceAlongSamples(progress, path.distanceSamples, path.distance), segmentSpeeds, pointStops, speed);
        return {track, path, motionProfile};
    }

    /**
     * 작성한 설정과 이벤트 data를 JSON으로 저장 가능한 독립 복사본으로 내보냅니다.
     *
     * @returns {U3dAppCameraTrack} 저장 설정을 모두 표현할 수 있는 최소 버전의 트랙
     */
    _exportTrack() {
        const hasSegmentSpeeds = this.#segmentSpeeds.some(speed => speed !== null);
        const hasPointStops = this.#pointStops.some(seconds => seconds > 0);
        const {position, rotation} = this._getOffset();
        const hasPositionOffset = Object.values(position).some(value => value !== 0);
        const hasRotationOffset = Object.values(rotation).some(value => value !== 0);
        const hasVersionThreeSettings = this.#lookAtKeyframes.length > 0 || hasPositionOffset || hasRotationOffset;
        const implicitPositionSpace = hasPositionOffset ? 'world' : 'local';
        const savePositionSpace = this.#positionOffsetSpace !== implicitPositionSpace;
        const saveLookAtBlend = this.#lookAtBlendPercent !== DEFAULT_LOOK_AT_BLEND_PERCENT;
        /** @type {U3dAppCameraTrack['version']} */
        let version = 1;
        if (saveLookAtBlend || this.#lookAtKeyframes.some(({endProgress}) => endProgress !== undefined)) version = 5;
        else if (savePositionSpace) version = 4;
        else if (hasVersionThreeSettings) version = 3;
        else if (hasSegmentSpeeds || hasPointStops) version = 2;
        /** @type {U3dAppCameraTrack} */
        const track = {type: 'shooting-track', version, coordinateSystem: 'EPSG:3857',
            points: this.#points.map(({x, y, z}) => ({x, y, z})),
            playback: {...(this.#timingMode === 'speed' ? {timingMode: 'speed', speed: this.#speed} : {timingMode: 'duration', duration: this.#duration}), loop: this.#loop},
            height: this.#height, smooth: this.#smooth,
            events: this.#sortedEvents().map(({id, progress, data}) => data === undefined ? {id, progress} : {id, progress, data: UCameraTrackMode.#copyJson(data)})};
        if (this.#pointSize !== DEFAULT_POINT_SIZE) track.pointSize = this.#pointSize;
        if (this.#trackPointRadius !== null) track.pointRadius = this.#trackPointRadius;
        if (saveLookAtBlend) track.lookAtBlendPercent = this.#lookAtBlendPercent;
        if (hasSegmentSpeeds) track.playback.segmentSpeeds = this.#segmentSpeeds.slice();
        if (hasPointStops) track.playback.pointStops = this.#pointStops.slice();
        if (version >= 4) track.positionOffsetSpace = this.#positionOffsetSpace;
        if (hasPositionOffset) track.positionOffset = position;
        if (hasRotationOffset) track.rotationOffset = rotation;
        if (this.#fixedTrackingPoint) {
            const {x, y, z} = this.#fixedTrackingPoint;
            track.trackingPoint = {x, y, z};
        }
        if (this.#lookAtKeyframes.length) {
            track.lookAtKeyframes = this.#lookAtKeyframes.map(({progress, endProgress, target: {x, y, z}}) =>
                ({progress, ...(endProgress === undefined ? {} : {endProgress}), target: {x, y, z}}));
        }
        return track;
    }

    /**
     * 검증과 경로 계산을 마친 설정으로 교체하고 편집 시작 위치로 돌아갑니다.
     *
     * @param {UCameraTrackModeTrackImport} prepared 적용할 트랙과 계산 경로
     */
    _importTrack(prepared) {
        this.#cancelGesture();
        this.#leavePreview();
        this.#stopMotion();
        this.#trackingPointPicking = null;
        const {track, path, motionProfile} = prepared;
        this.#positionOffsetSpace = track.positionOffsetSpace ?? (track.positionOffset === undefined ? 'local' : 'world');
        this.#setOffsetValues(track.positionOffset ?? ZERO_OFFSET, track.rotationOffset ?? ZERO_OFFSET);
        const point = track.trackingPoint;
        this.#fixedTrackingPoint = point ? new THREE.Vector3(point.x, point.y, point.z) : null;
        this.#lookAtBlendPercent = track.lookAtBlendPercent ?? DEFAULT_LOOK_AT_BLEND_PERCENT;
        this.#setLookAtKeyframes((track.lookAtKeyframes ?? []).map(({progress, endProgress, target}) => ({
            progress, ...(endProgress === undefined ? {} : {endProgress}), target: new THREE.Vector3(target.x, target.y, target.z)
        })));
        this.#selectedLookAtKeyframe = null;
        this.#points = path.points;
        this.#segmentSpeeds = track.playback.segmentSpeeds ?? Array(Math.max(0, this.#points.length - 1)).fill(null);
        this.#pointStops = track.playback.pointStops ?? Array(this.#points.length).fill(0);
        this.#motionProfile = null;
        this.#motionElapsed = 0;
        this.#trackUndo.length = 0;
        this.#pointSize = track.pointSize ?? DEFAULT_POINT_SIZE;
        this.#trackPointRadius = track.pointRadius ?? this.#importedPointRadius();
        this.#trackingPointSelected = this.#fixedTrackingPoint !== null;
        this.#selectedIndex = !this.#trackingPointSelected && this.#points.length ? 0 : -1;
        this.#tool = this.#points.length || this.#trackingPointSelected ? 'edit' : 'draw';
        this.#timingMode = track.playback.timingMode;
        if (track.playback.timingMode === 'speed') this.#speed = track.playback.speed;
        else this.#duration = track.playback.duration;
        this.#loop = track.playback.loop;
        this.#height = track.height;
        this.#smooth = track.smooth;
        this.#events = new Map(track.events.map(event => [event.id, event]));
        this.#eventSequence = 0;
        this.#progress = 0;
        this.#playbackDirection = 1;
        this.#eventLoopIndex = 0;
        this.#eventStartPending = true;
        this.#eventSelectionVersion++;
        this.#message = '';
        this.#rebuild(path, motionProfile);
    }

    /**
     * 진행률에 대응하는 실제 누적 거리를 구합니다.
     *
     * @param {number} progress 0 이상 1 이하의 경로 길이 비율
     * @returns {number} 시작점부터의 누적 거리(m)
     */
    #distanceAtProgress(progress) {
        return UCameraTrackMode.#distanceAlongSamples(progress, this.#distanceSamples, this.#distance);
    }

    /**
     * 진행률을 기준으로 인접한 거리 표본의 누적 거리를 선형 보간합니다.
     *
     * @param {number} progress 0 이상 1 이하의 경로 길이 비율
     * @param {UCameraTrackModePath['distanceSamples']} samples 진행률 오름차순의 거리 표본
     * @param {number} distance 경로의 전체 실제 거리(m)
     * @returns {number} 시작점부터의 누적 거리(m)
     */
    static #distanceAlongSamples(progress, samples, distance) {
        if (samples.length < 2 || progress <= 0) return 0;
        if (progress >= 1) return distance;
        let low = 1, high = samples.length - 1;
        while (low < high) {
            const middle = (low + high) >> 1;
            if (samples[middle].progress < progress) low = middle + 1;
            else high = middle;
        }
        const a = samples[low - 1], b = samples[low];
        return THREE.MathUtils.lerp(a.distance, b.distance, (progress - a.progress) / (b.progress - a.progress));
    }

    /**
     * 실제 누적 거리 표본을 이분 탐색하고 인접 표본의 진행률을 선형 보간합니다.
     *
     * @param {number} distance 트랙 시작점부터의 누적 거리(m)
     * @returns {number} 0 이상 1 이하의 경로 진행률
     */
    #progressAtDistance(distance) {
        const samples = this.#distanceSamples;
        if (samples.length < 2 || distance <= 0) return 0;
        if (distance >= this.#distance) return 1;
        let low = 1, high = samples.length - 1;
        while (low < high) {
            const middle = (low + high) >> 1;
            if (samples[middle].distance < distance) low = middle + 1;
            else high = middle;
        }
        const a = samples[low - 1], b = samples[low];
        const fraction = b.distance === a.distance ? 1 : (distance - a.distance) / (b.distance - a.distance);
        return THREE.MathUtils.lerp(a.progress, b.progress, fraction);
    }

    /**
     * 앱에서 검증한 지점 정보를 저장합니다.
     *
     * @param {U3dAppCameraTrackEventOptions} options 지점 정보
     * @returns {string} 등록 지점 식별자
     */
    _addEvent(options) {
        let id = options.id;
        if (id === undefined) {
            do { id = `shooting-event-${++this.#eventSequence}`; } while (this.#events.has(id));
        }
        if (this.#events.has(id)) throw new Error(`이미 등록한 촬영 지점 id입니다: ${id}`);
        this.#events.set(id, {id, progress: options.progress, data: options.data});
        this.#notify();
        return id;
    }

    /**
     * 지점 정보의 복사본을 진행률과 등록 순서로 반환합니다.
     *
     * @returns {Array<U3dAppCameraTrackEvent>} 지점 목록
     */
    _getEvents() {
        return this.#sortedEvents().map(event => ({...event}));
    }

    /**
     * 지정 지점을 제거합니다.
     *
     * @param {string} id 지점 식별자
     * @returns {boolean} 제거 여부
     */
    _removeEvent(id) {
        const removed = this.#events.delete(id);
        if (removed) this.#notify();
        return removed;
    }

    /** 등록 지점을 모두 제거합니다. */
    _clearEvents() {
        if (!this.#events.size) return;
        this.#events.clear();
        if (!this._disposed) this.#notify();
    }

    /**
     * UI의 이벤트 입력을 모두 검증한 뒤 교체하며 이름 변경 시에도 등록 순서를 유지합니다.
     *
     * @param {string | null} originalId 수정할 기존 ID이며 새 등록이면 null
     * @param {U3dAppCameraTrackEventOptions} options 명시적인 ID와 JSON 호환 data를 포함한 입력
     * @returns {string} 저장한 ID
     */
    #saveEvent(originalId, options) {
        if (typeof options.id !== 'string' || !options.id.trim()) throw new TypeError('이벤트 ID를 입력해 주세요.');
        if (typeof options.progress !== 'number' || !Number.isFinite(options.progress) || options.progress < 0 || options.progress > 1) {
            throw new RangeError('이벤트 위치는 0% 이상 100% 이하이어야 합니다.');
        }
        // UI의 데이터는 파일과 같은 JSON 계약을 적용하되 기존 API의 임의 data 계약은 유지합니다.
        const data = options.data === undefined ? undefined : UCameraTrackMode.#copyJson(options.data);
        if (originalId === null) return this.#app.addCameraTrackEvent({id: options.id, progress: options.progress, data});
        if (!this.#events.has(originalId)) throw new Error('수정할 이벤트가 없습니다. 새 이벤트로 등록해 주세요.');
        if (options.id !== originalId && this.#events.has(options.id)) throw new Error(`이미 등록한 촬영 지점 id입니다: ${options.id}`);
        const next = {id: options.id, progress: options.progress, data};
        // 이름을 바꿔도 같은 위치 이벤트 사이의 등록 순서는 유지하고 이전 예약 참조만 무효화합니다.
        this.#events = new Map([...this.#events].map(([id, event]) => id === originalId ? [next.id, next] : [id, event]));
        this.#notify();
        return next.id;
    }

    /**
     * 장면에서 편집 지점 선택에 사용할 교차점을 조회합니다.
     *
     * @param {{normalizedX: number, normalizedY: number}} normalized 정규화 화면 좌표
     * @param {boolean} includeComments 주석 장면의 표면 포함 여부
     */
    #trackingSurfaceHits(normalized, includeComments) {
        const scenes = [this.#app.getExternalScene()];
        if (includeComments) scenes.push(this.#app.getSceneComment());
        const roots = new Set([...this.#app.getInstanceScenesFromModelAndTerrainLayers(), ...scenes]);
        return this.#app.intersectAtPixel(normalized, false, true, scenes, {usevisible: true})
            .filter(hit => hit.object?.isObject3D && this.#isTrackingSurface(hit.object, roots));
    }

    /**
     * 편집 시 선택할 수 있는 표면의 장면 소속과 표시 상태를 확인합니다.
     *
     * @param {import('three').Object3D} object 교차한 장면 객체
     * @param {Set<import('three').Object3D>} roots 표면 선택을 허용한 장면 루트
     */
    #isTrackingSurface(object, roots) {
        for (let current = /** @type {(import('three').Object3D & Partial<{_disposed: boolean, _sleeping: boolean, _isHelper: boolean, isBarrierMesh: boolean}>) | null} */ (object); current; current = current.parent) {
            if (current === this.#trackingMarker || current === this.#trackPointMesh || current === this.#group
                || current === this.#gizmo || current === this.#gizmoTarget
                || current._disposed || current._sleeping
                || current.visible === false || current._isHelper || current.isBarrierMesh
                || current.type?.endsWith('Helper')) return false;
            if (roots.has(current)) return true;
        }
        return false;
    }

    /**
     * 교차점 타입에 따라 객체 좌표를 월드 좌표(EPSG:3857)로 변환합니다.
     *
     * @param {import('three').Intersection} hit 장면이나 표식에 대한 교차 결과
     */
    #worldHitPoint(hit) {
        if (!hit.point || !(/** @type {Array<'x' | 'y' | 'z'>} */ (['x', 'y', 'z'])).every(axis => Number.isFinite(hit.point[axis]))) return null;
        const point = new THREE.Vector3(hit.point.x, hit.point.y, hit.point.z);
        // 엔진의 InstancedMesh2는 객체 기준 광선으로 검사하므로 교차점을 월드 좌표로 바꿉니다.
        if (/** @type {import('three').Object3D & Partial<{isInstancedMesh2: boolean}>} */ (hit.object).isInstancedMesh2) {
            hit.object.updateWorldMatrix(true, false);
            point.applyMatrix4(hit.object.matrixWorld);
        }
        return (/** @type {Array<'x' | 'y' | 'z'>} */ (['x', 'y', 'z'])).every(axis => Number.isFinite(point[axis])) ? point : null;
    }

    /**
     * 장면 표면을 우선하고, 교차할 표면이 없으면 트랙 그리기의 편집 평면을 사용합니다.
     *
     * @param {PointerEvent} event 편집 영역의 장면 선택 입력
     * @returns {import('three').Vector3 | null} 추가 높이를 적용하지 않은 월드 좌표(EPSG:3857)이며 교차점이 없으면 null
     */
    #findTrackingPoint(event) {
        const normalized = this.#normalized(event);
        if (!normalized) return null;
        for (const hit of this.#trackingSurfaceHits(normalized, true)) {
            const point = this.#worldHitPoint(hit);
            if (point) return point;
        }
        return this.#onPlane(event, this.#app.getMapControl()?.target.z ?? 0);
    }

    #editableTrackingPoint() {
        return this.#selectedLookAtKeyframe?.target ?? this.#fixedTrackingPoint;
    }

    /**
     * 표식의 화면 크기 기준을 장면 단위의 반지름으로 환산합니다.
     *
     * @param {import('three').Vector3} point 표식 위치
     */
    #worldMarkerRadius(point) {
        const camera = this.#app.getCamera();
        const height = Math.max(1, this.#app.getCanvas().getBoundingClientRect().height);
        const depth = camera.isOrthographicCamera ? 1 : point.distanceTo(camera.getWorldPosition(this.#screen));
        const radius = 28 * depth / (height * Math.abs(camera.projectionMatrix.elements[5]));
        // 지정할 때는 찾기 쉬운 크기로 시작하고, 이후에는 장면 안에서 같은 크기를 유지합니다.
        return THREE.MathUtils.clamp(Number.isFinite(radius) ? radius : 4, 0.5, 24);
    }

    /** 저장된 기본 반경이 없으면 가까운 점을 기준으로 삼아 먼 첫 점 때문에 구체가 커지는 것을 줄입니다. */
    #importedPointRadius() {
        if (!this.#points.length) return null;
        const cameraPosition = this.#app.getCamera().getWorldPosition(this.#screen);
        let nearest = this.#points[0];
        let nearestDistance = nearest.distanceToSquared(cameraPosition);
        for (const point of this.#points) {
            const distance = point.distanceToSquared(cameraPosition);
            if (distance < nearestDistance) {
                nearest = point;
                nearestDistance = distance;
            }
        }
        return this.#worldMarkerRadius(nearest) * 0.5;
    }

    #beginTrackingEdit() {
        this.#cancelGesture();
        this.#leavePreview();
        this.#tool = 'edit';
        this.#stopMotion();
    }

    /**
     * @param {number} progress 시선을 지정할 0 이상 1 이하의 트랙 진행률
     * @param {number} [endProgress] 시선 구간을 끝낼 진행률. 생략하면 한 지점에 지정
     */
    #pickLookAtKeyframe(progress, endProgress) {
        if (!Number.isFinite(progress) || progress < 0 || progress > 1 || this.#length <= 1e-6) return;
        if (endProgress !== undefined && (!Number.isFinite(endProgress) || endProgress <= progress || endProgress > 1)) return;
        const enabled = this.#trackingPointPicking?.progress !== progress;
        this.#beginTrackingEdit();
        this.#trackingPointPicking = enabled ? {progress, endProgress} : null;
        this.#message = enabled ? '바라볼 지점을 클릭하세요. Esc로 취소합니다.' : '';
        this.#notify();
        if (enabled) /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface.focus({preventScroll: true});
    }

    /** @param {CameraTrackLookAtKeyframe | null} keyframe 편집할 키프레임, 또는 고정 시선의 null */
    #selectTrackingPoint(keyframe = null) {
        if (!keyframe && !this.#fixedTrackingPoint) return;
        this.#beginTrackingEdit();
        this.#trackingPointPicking = null;
        this.#selectedLookAtKeyframe = keyframe;
        this.#trackingPointSelected = true;
        this.#selectedIndex = -1;
        this.#message = '';
        this.#updateSelection();
        if (keyframe) this.#seek(keyframe.progress);
        else {
            this.#updateCamera();
            this.#notify();
        }
        /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface.focus({preventScroll: true});
    }

    #clearTrackingTarget() {
        this.#cancelGesture();
        this.#trackingPointPicking = null;
        if (!this.#selectedLookAtKeyframe) this.#trackingPointSelected = false;
        this.#fixedTrackingPoint = null;
        this.#message = '';
        this.#updateCamera();
        if (this.#preview) this.#applyCamera();
        this.#notify();
    }

    /** @param {number} progress 편집할 시선 키프레임의 진행률 */
    #editLookAtKeyframe(progress) {
        const keyframe = this.#lookAtKeyframes.find(keyframe => keyframe.progress === progress);
        if (keyframe) this.#selectTrackingPoint(keyframe);
    }

    /** @param {number} progress 삭제할 시선 키프레임의 진행률 */
    #deleteLookAtKeyframe(progress) {
        const index = this.#lookAtKeyframes.findIndex(keyframe => keyframe.progress === progress);
        if (index < 0) return;
        this.#cancelGesture();
        const keyframes = this.#lookAtKeyframes.slice();
        const [removed] = keyframes.splice(index, 1);
        this.#setLookAtKeyframes(keyframes);
        if (removed === this.#selectedLookAtKeyframe) {
            this.#selectedLookAtKeyframe = null;
            this.#trackingPointSelected = false;
        }
        this.#trackingPointPicking = null;
        this.#message = '';
        this.#updateCamera();
        if (this.#preview) this.#applyCamera();
        this.#notify();
    }

    /** @param {1 | -1} [direction=1] 이벤트를 정렬할 진행 방향 */
    #sortedEvents(direction = 1) {
        return [...this.#events.values()].sort((a, b) => direction * (a.progress - b.progress));
    }

    /**
     * 현재 재생 구간에 등록된 이벤트를 진행 방향으로 전달합니다.
     *
     * @param {Array<U3dAppCameraTrackEvent>} events 진행 방향으로 정렬된 이벤트
     * @param {number} from 구간 시작 진행률
     * @param {number} to 구간 끝 진행률
     * @param {boolean} includeFrom 구간 시작점 이벤트 포함 여부
     * @param {1 | -1} direction 재생 방향
     * @param {number} loopIndex 현재 재생 회차
     * @param {number} revision 이벤트 전달을 시작한 편집 상태 번호
     */
    #emitEventRange(events, from, to, includeFrom, direction, loopIndex, revision) {
        for (const event of events) {
            if (direction * (event.progress - to) > 0) break;
            const fromOffset = direction * (event.progress - from);
            if (fromOffset < 0 || (!includeFrom && fromOffset === 0)) continue;
            if (!this.#eventTraversalValid(revision)) return false;
            // 수신 함수가 지점을 삭제하거나 같은 id로 교체해도 현재 프레임의 오래된 등록을 실행하지 않습니다.
            if (this.#events.get(event.id) !== event) continue;
            /** @type {U3dAppCameraTrackEventPayload} */
            const payload = {
                type: 'camera-track-event', target: this.#app, id: event.id, progress: event.progress,
                playbackProgress: this.#progress, loopIndex, data: event.data,
                position: this.#samplePoint(event.progress), camera: this._camera
            };
            this.#app.emit(payload);
            if (!this.#eventTraversalValid(revision)) return false;
        }
        return true;
    }

    /**
     * 이벤트 전달 중에 모드나 미리보기 상태가 바뀌었는지 확인합니다.
     *
     * @param {number} revision 이벤트 전달을 시작한 편집 상태 번호
     */
    #eventTraversalValid(revision) {
        return !this._disposed && this.#eventRevision === revision
            && this.#preview?.camera === this.#app.getCamera();
    }

    /**
     * 한 프레임에 통과한 시작점과 반복 구간의 이벤트를 전달합니다.
     *
     * @param {number} previous 직전 프레임의 진행률
     * @param {number} loops 이 프레임에 완료한 회차 수
     * @param {boolean} startPending 시작점 이벤트 전달 여부
     * @param {1 | -1} direction 이번 프레임의 재생 방향
     * @param {number} loopIndex 직전 프레임의 회차
     * @param {number} revision 이벤트 전달을 시작한 편집 상태 번호
     */
    #emitCrossedEvents(previous, loops, startPending, direction, loopIndex, revision) {
        const events = this.#sortedEvents(direction);
        if (!events.length) return;
        const start = direction === 1 ? 0 : 1;
        const finish = 1 - start;
        this.#emittingEvents = true;
        try {
            for (let lap = 0; lap <= loops; lap++) {
                const from = lap === 0 ? previous : start;
                const to = lap < loops ? finish : this.#progress;
                if (!this.#emitEventRange(events, from, to, startPending || lap > 0, direction, loopIndex + lap, revision)) return;
            }
        } finally {
            this.#emittingEvents = false;
        }
    }

    /**
     * 편집 도구 전환, 트랙 점 편집, 미리보기 재생과 녹화 명령을 처리합니다.
     *
     * @param {string} action 편집 화면 명령
     */
    #action(action) {
        if (this._disposed) return;
        if (action === 'record') {
            this.#toggleRecording();
            return;
        }
        if (action === 'undo') {
            this.#undoTrackEdit();
            return;
        }
        if (action === 'apply-point-z-to-all') {
            this.#applyPointZToAll();
            return;
        }
        this.#message = '';
        this.#trackingPointPicking = null;
        this.#cancelGesture();
        if (action === 'close') {
            this.#app.setCameraTrackMode(false);
            return;
        }
        if (['draw', 'edit', 'navigate', 'finish'].includes(action)) {
            this.#leavePreview();
            this.#tool = action === 'finish' ? 'edit' : /** @type {'draw' | 'edit' | 'navigate'} */ (action);
            if (this.#tool !== 'navigate') this.#stopMotion();
        } else if (action === 'insert' && !this.#preview && this.#length > 1e-6) {
            this.#tool = this.#tool === 'insert' ? 'edit' : 'insert';
            this.#stopMotion();
            if (this.#tool === 'insert') /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface.focus({preventScroll: true});
        } else if (action === 'delete' && !this.#preview) {
            if (this.#trackingPointSelected) {
                if (this.#selectedLookAtKeyframe) this.#deleteLookAtKeyframe(this.#selectedLookAtKeyframe.progress);
                else this.#clearTrackingTarget();
                return;
            }
            if (this.#selectedIndex >= 0) {
                const index = this.#selectedIndex;
                const points = this.#points.slice();
                const [point] = points.splice(index, 1);
                const segmentSpeeds = this.#segmentSpeeds.slice();
                const pointStops = this.#pointStops.slice();
                if (segmentSpeeds.length) segmentSpeeds.splice(Math.min(index, segmentSpeeds.length - 1), 1);
                pointStops.splice(index, 1);
                const prepared = this.#prepareEditedPath(points, segmentSpeeds, pointStops);
                if (!prepared) return;
                this.#recordTrackUndo(() => { this.#points.splice(index, 0, point); });
                this.#points = points;
                this.#segmentSpeeds = segmentSpeeds;
                this.#pointStops = pointStops;
                this.#selectedIndex = Math.min(this.#selectedIndex, this.#points.length - 1);
                this.#rebuild(prepared.path, prepared.profile);
            }
        } else if (action === 'clear' && !this.#preview) {
            if (this.#points.length) {
                const points = this.#points;
                const events = new Map(this.#events);
                const keyframes = this.#lookAtKeyframes;
                const progress = this.#progress;
                this.#recordTrackUndo(() => {
                    this.#points = points;
                    this.#events = new Map([...events, ...this.#events]);
                    this.#setLookAtKeyframes(keyframes);
                    this.#progress = progress;
                    this.#eventPositionRevision++;
                    this.#eventSelectionVersion++;
                    this.#eventStartPending = progress === (this.#playbackDirection === 1 ? 0 : 1);
                });
            }
            this.#points = [];
            this.#pointProgresses = [];
            this.#setLookAtKeyframes([]);
            if (this.#selectedLookAtKeyframe) this.#trackingPointSelected = false;
            this.#selectedLookAtKeyframe = null;
            this.#segmentSpeeds = [];
            this.#pointStops = [];
            this.#selectedIndex = -1;
            this.#progress = 0;
            this.#motionElapsed = 0;
            this.#eventSelectionVersion++;
            this.#eventPositionRevision++;
            this._clearEvents();
            this.#eventLoopIndex = 0;
            this.#eventStartPending = true;
            this.#rebuild();
        } else if (action === 'preview') {
            if (this.#preview) this.#leavePreview();
            else this.#enterPreview();
        } else if (action === 'play' || action === 'play-reverse') {
            this.#togglePlayback(action === 'play' ? 1 : -1);
        } else if (action === 'stop') {
            this.#progress = 0;
            this.#motionElapsed = 0;
            this.#playbackDirection = 1;
            this.#eventLoopIndex = 0;
            this.#eventStartPending = true;
            this.#leavePreview();
            this.#updateCamera();
        }
        this.#notify();
    }

    /**
     * 같은 방향 버튼으로 재생을 일시정지하고, 다른 방향 버튼으로 현재 위치에서 방향을 전환합니다.
     *
     * @param {1 | -1} direction 정방향 1 또는 역방향 -1
     */
    #togglePlayback(direction) {
        if (this.#cancelRecordingFinish) this.#stopRecording();
        this.#eventRevision++;
        const directionChanged = direction !== this.#playbackDirection;
        if (this.#playing && !directionChanged) {
            this.#playing = false;
            this.#lastTime = null;
            return;
        }
        if (!this.#enterPreview()) return;

        const forward = direction === 1;
        const profile = this.#motionProfile;
        const atPlaybackEnd = forward ? this.#progress >= 1 : this.#progress <= 0;
        const finished = profile ? (forward ? this.#motionElapsed >= profile.duration : this.#motionElapsed <= 0) : atPlaybackEnd;
        if (finished) {
            this.#progress = forward ? 0 : 1;
            this.#motionElapsed = forward ? 0 : (profile?.duration ?? 0);
            this.#updateCamera();
        }
        if (finished || directionChanged) {
            this.#eventLoopIndex = 0;
            this.#eventStartPending = this.#progress === (forward ? 0 : 1);
        }
        this.#playbackDirection = direction;
        this.#playing = true;
        this.#lastTime = null;
        this.#applyCamera();
    }

    /** 트랙 시점에서 녹화를 시작하거나 현재 녹화만 중지합니다. */
    #toggleRecording() {
        const view = this.#view;
        if (!view) return;
        const recording = view._isRecording();
        if (recording || this.#cancelRecordingFinish) {
            this.#stopRecording();
            if (recording) return;
        }
        if (!this.#canPreview()) return;

        this.#message = '';
        this.#trackingPointPicking = null;
        this.#cancelGesture();
        const wasPreviewing = Boolean(this.#preview);
        if (!this.#enterPreview()) return;
        if (view._startRecording(this.#app.getCanvas())) {
            if (!this.#playing) this.#togglePlayback(this.#playbackDirection);
        } else if (!wasPreviewing) {
            this.#leavePreview();
        }
        this.#notify();
    }

    /** 마지막 카메라 자세가 실제로 그려지고 브라우저가 캔버스를 캡처할 때까지 기다립니다. */
    #finishRecordingAfterDraw() {
        const key = `camera-track-recording-${THREE.MathUtils.generateUUID()}`;
        /** @type {number | null} */
        let stopFrame = null;
        // 렌더링이 중지되면 그 시점까지 기록된 파일이라도 저장합니다.
        const timeout = window.setTimeout(() => this.#stopRecording(), 1000);
        this.#cancelRecordingFinish = () => {
            this.#app.removeRenderAfter(key);
            if (stopFrame !== null) window.cancelAnimationFrame(stopFrame);
            window.clearTimeout(timeout);
        };
        this.#app.setRenderAfter(key, (
            /** @type {import('@URenderer').URenderer} */ _renderer,
            /** @type {import('@UScene').UScene} */ _scene,
            /** @type {import('three').Camera} */ camera
        ) => {
            if (camera !== this.#preview?.camera) return;
            this.#app.removeRenderAfter(key);
            this.#view?._requestRecordingFrame();
            stopFrame = window.requestAnimationFrame(() => this.#stopRecording());
        });
    }

    /**
     * 예약된 녹화 종료를 해제하고 파일 저장 또는 취소를 패널에 전달합니다.
     *
     * @param {boolean} [save=true] 기록한 영상을 저장할지 여부
     */
    #stopRecording(save = true) {
        this.#cancelRecordingFinish?.();
        this.#cancelRecordingFinish = null;
        this.#view?._stopRecording(save);
    }

    #recordTrackUndo(restore = () => {}) {
        const selectedIndex = this.#selectedIndex;
        const trackingSelected = this.#trackingPointSelected;
        const selectedLookAtKeyframe = this.#selectedLookAtKeyframe;
        const radius = this.#trackPointRadius;
        const segmentSpeeds = this.#segmentSpeeds;
        const pointStops = this.#pointStops;
        this.#trackUndo.push(() => {
            restore();
            this.#segmentSpeeds = segmentSpeeds;
            this.#pointStops = pointStops;
            this.#selectedIndex = selectedIndex;
            this.#selectedLookAtKeyframe = selectedLookAtKeyframe && this.#lookAtKeyframes.includes(selectedLookAtKeyframe)
                ? selectedLookAtKeyframe : null;
            this.#trackingPointSelected = trackingSelected && this.#editableTrackingPoint() !== null;
            this.#trackPointRadius = radius;
        });
        if (this.#trackUndo.length > TRACK_UNDO_LIMIT) this.#trackUndo.shift();
    }

    #undoTrackEdit() {
        if (this._disposed || this.#preview) return false;
        if (this.#gesture?.point) {
            this.#cancelGesture();
            return true;
        }
        const undo = this.#trackUndo.pop();
        if (!undo) return false;
        this.#cancelGesture();
        this.#trackingPointPicking = null;
        this.#message = '';
        if (this.#tool !== 'draw') this.#tool = 'edit';
        this.#stopMotion();
        undo();
        this.#rebuild();
        return true;
    }

    /**
     * 선택한 트랙 점을 편집 대상으로 지정합니다.
     *
     * @param {number} index 트랙 점 인덱스
     */
    #selectPoint(index) {
        if (this.#preview || !Number.isInteger(index) || !this.#points[index]) return;
        this.#cancelGesture();
        this.#trackingPointPicking = null;
        this.#message = '';
        this.#trackingPointSelected = false;
        this.#selectedLookAtKeyframe = null;
        this.#selectedIndex = index;
        if (this.#tool === 'insert') this.#tool = 'edit';
        this.#updateSelection();
        this.#notify();
    }

    /**
     * 선택한 점의 좌표를 바꾸고 실행 취소 기록을 남깁니다.
     *
     * @param {string} axis 수정할 x, y 또는 z 축
     * @param {number} value 해당 축의 새 좌표 값
     */
    #setPointCoordinate(axis, value) {
        if (this.#preview || !['x', 'y', 'z'].includes(axis) || !Number.isFinite(value)) return;
        this.#cancelGesture();
        const point = this.#points[this.#selectedIndex];
        if (!point || point[/** @type {'x' | 'y' | 'z'} */ (axis)] === value) return;
        this.#trackingPointPicking = null;
        this.#message = '';
        if (this.#tool === 'insert') this.#tool = 'edit';
        const original = point[/** @type {'x' | 'y' | 'z'} */ (axis)];
        this.#recordTrackUndo(() => { point[/** @type {'x' | 'y' | 'z'} */ (axis)] = original; });
        point[/** @type {'x' | 'y' | 'z'} */ (axis)] = value;
        this.#rebuild();
    }

    /** 선택한 트랙 점의 Z 좌표를 전체 트랙에 적용하고 한 번에 되돌릴 수 있도록 기록합니다. */
    #applyPointZToAll() {
        if (this.#preview || this.#points.length < 2) return;
        this.#cancelGesture();
        const selected = this.#points[this.#selectedIndex];
        if (!selected || !Number.isFinite(selected.z)) return;
        const {z} = selected;
        const changed = this.#points.filter(point => point.z !== z);
        if (!changed.length) return;
        const candidates = this.#points.map(point => point.z === z ? point : point.clone().setZ(z));
        const prepared = this.#prepareEditedPath(candidates, this.#segmentSpeeds, this.#pointStops);
        if (!prepared) return;
        this.#trackingPointPicking = null;
        this.#message = '';
        if (this.#tool === 'insert') this.#tool = 'edit';
        const previousZ = changed.map(point => point.z);
        // 이전 실행 취소 기록이 같은 점 객체를 참조하므로 기존 객체의 Z만 바꿉니다.
        this.#recordTrackUndo(() => {
            changed.forEach((point, index) => { point.z = previousZ[index]; });
        });
        for (const point of changed) point.z = z;
        this.#rebuild(prepared.path, prepared.profile);
    }

    /**
     * 편집 화면에서 전달한 재생·그리기·시선 전환 설정과 포인트 표시 크기를 적용합니다.
     *
     * @param {string} name 변경할 옵션 이름
     * @param {number | boolean | string} value 옵션의 새 값
     */
    #setOption(name, value) {
        if (name === 'duration' && Number.isFinite(value) && /** @type {number} */ (value) > 0) {
            this._setDuration(/** @type {number} */ (value));
            return;
        } else if (name === 'speed' && Number.isFinite(value) && /** @type {number} */ (value) > 0) {
            this._setSpeed(/** @type {number} */ (value));
            return;
        } else if (name === 'timingMode') {
            if (value === 'speed') this._setSpeed(Number.isFinite(this.#speed) && this.#speed > 0 ? this.#speed : 10);
            else if (value === 'duration') this._setDuration(Number.isFinite(this.#duration) && this.#duration > 0 ? this.#duration : 10);
            return;
        } else if (name === 'pointSize') {
            if (typeof value !== 'number' || !Number.isInteger(value) || value < 10 || value > 200 || value === this.#pointSize) return;
            this.#pointSize = value;
            const mesh = this.#trackPointMesh;
            if (mesh && this.#trackPointRadius !== null) {
                const radius = this.#trackPointRadius * (value / 100);
                mesh.updateInstances((/** @type {import('@InstancedMeshExtension/core/InstancedEntity').InstancedEntity} */ instance) => {
                    instance.scale.setScalar(radius);
                });
                mesh.boundingSphere = null;
            }
        } else if (name === 'lookAtBlendPercent') {
            if (typeof value !== 'number' || !Number.isInteger(value) || value < MIN_LOOK_AT_BLEND_PERCENT ||
                value > MAX_LOOK_AT_BLEND_PERCENT || value === this.#lookAtBlendPercent) return;
            this.#lookAtBlendPercent = value;
            this.#setLookAtKeyframes(this.#lookAtKeyframes);
            this.#updateCamera();
            if (this.#preview) this.#applyCamera();
        } else if (name === 'height' && Number.isFinite(value)) this.#height = /** @type {number} */ (value);
        else if (name === 'loop') {
            this.#loop = Boolean(value);
            this.#eventRevision++;
        }
        else if (name === 'smooth' && !this.#preview && this.#smooth !== Boolean(value)) {
            const smooth = Boolean(value);
            const prepared = this.#prepareEditedPath(this.#points, this.#segmentSpeeds, this.#pointStops, smooth);
            if (!prepared) return;
            this.#smooth = smooth;
            this.#rebuild(prepared.path, prepared.profile);
        }
        this.#notify();
    }

    /**
     * 트랙 위치를 탐색하고 새 위치에 대응하는 재생 일정의 경과 시간과 카메라 자세를 맞춥니다.
     *
     * @param {number} value 0 이상 1 이하로 제한할 목표 진행률
     */
    #seek(value) {
        if (!Number.isFinite(value)) return;
        if (this.#cancelRecordingFinish) this.#stopRecording();
        this.#trackingPointPicking = null;
        this.#eventPositionRevision++;
        this.#message = '';
        this.#progress = THREE.MathUtils.clamp(value, 0, 1);
        if (this.#motionProfile) this.#motionElapsed = INTERNAL.motionProfileTimeAtProgress(this.#motionProfile, this.#progress,
            progress => this.#distanceAtProgress(progress), 0, this.#playbackDirection);
        this.#eventRevision++;
        this.#eventLoopIndex = 0;
        this.#eventStartPending = this.#progress === (this.#playbackDirection === 1 ? 0 : 1);
        this.#lastTime = null;
        this.#updateCamera();
        if (this.#preview) this.#applyCamera();
        this.#notify();
    }

    /** 선택한 트랙 점을 실제 100m 상공에서 비스듬히 내려다보는 편집 시점을 맞춥니다. */
    #focusTrackPoint() {
        const point = this.#points[this.#selectedIndex];
        if (this._disposed || this.#preview || !point) return;
        this.#stopMotion();
        if (this._disposed || this.#preview || this.#points[this.#selectedIndex] !== point) return;

        const control = this.#app.getMapControl();
        const height = TRACK_POINT_VIEW_HEIGHT_METERS / UMathEngine.getRealScaleAtGoogle(point.y);
        const tilt = control.minPolarAngle === control.maxPolarAngle
            ? 0 : THREE.MathUtils.degToRad(TRACK_POINT_VIEW_TILT_DEGREES);
        const horizontalDistance = height * Math.tan(tilt);
        const azimuth = control.getAzimuthalAngle();
        const position = new THREE.Vector3(
            point.x + Math.sin(azimuth) * horizontalDistance,
            point.y - Math.cos(azimuth) * horizontalDistance,
            point.z + height
        );
        control._setMapRegionView(position, point, 0);
        if (this._disposed) return;
        this.#app.drawWork(0.2);
        this.#app.updateData();
    }

    /**
     * 편집 영역에서 점 이동이나 중간 점 삽입을 시작하고 시선 지점 선택을 처리합니다.
     *
     * @param {PointerEvent} event 포인터 누름 이벤트
     */
    #pointerDown(event) {
        if (event.button !== 0 || this.#preview || this.#gesture) return;
        if (this.#isEditing()) {
            this.#startEditDrag(event);
            return;
        }
        if (!this.#trackingPointPicking && this.#tool !== 'insert') return;
        event.preventDefault();
        const surface = /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface;
        surface.focus({preventScroll: true});
        if (this.#trackingPointPicking) {
            try {
                const point = this.#findTrackingPoint(event);
                if (point && (/** @type {Array<'x' | 'y' | 'z'>} */ (['x', 'y', 'z'])).every(axis => Number.isFinite(point[/** @type {'x' | 'y' | 'z'} */ (axis)]))) {
                    const {progress, endProgress} = this.#trackingPointPicking;
                    const keyframe = {progress, ...(endProgress === undefined ? {} : {endProgress}), target: point};
                    const keyframes = this.#lookAtKeyframes.filter(item => item.progress !== progress);
                    keyframes.push(keyframe);
                    keyframes.sort((a, b) => a.progress - b.progress);
                    this.#setLookAtKeyframes(keyframes);
                    this.#selectTrackingPoint(keyframe);
                    return;
                }
                this.#message = '장면이나 편집 평면이 보이는 위치를 선택해 주세요.';
            } catch {
                this.#message = '시선 지점을 지정하지 못했습니다. 장면에서 다시 클릭해 주세요.';
            }
            this.#notify();
            return;
        }
        this.#gesture = {pointerId: event.pointerId, x: event.clientX, y: event.clientY};
        surface.setPointerCapture(event.pointerId);
    }

    /**
     * 화면에서 맞힌 점이나 기즈모(gizmo) 핸들의 편집을 시작합니다. <br>
     * 편집 대상을 잡으면 입력을 편집 영역에 캡처하고 카메라 조작을 일시 중단합니다.
     *
     * @param {PointerEvent} event 캔버스의 기본 포인터 누름 이벤트
     */
    #startEditDrag(event) {
        const picked = this.#hitEditMarker(event);
        let point;
        let pointer = null;
        if (picked === 'tracking') point = this.#editableTrackingPoint();
        else if (picked !== null) point = this.#points[picked];
        else {
            this.#syncGizmo();
            pointer = this.#gizmoPointer(event);
            if (!pointer || !/** @type {UCameraTrackModeGizmo} */ (this.#gizmo).enabled) return;
            /** @type {UCameraTrackModeGizmo} */ (this.#gizmo).pointerHover(pointer);
            if (/** @type {UCameraTrackModeGizmo} */ (this.#gizmo).axis === null) return;
            point = this.#trackingPointSelected ? this.#editableTrackingPoint() : this.#points[this.#selectedIndex];
        }
        if (!point) return;
        event.preventDefault();
        event.stopPropagation();
        if (picked === 'tracking') this.#selectTrackingPoint(this.#selectedLookAtKeyframe);
        else {
            this.#stopMotion();
            if (picked !== null) this.#selectPoint(picked);
        }
        /** @type {UCameraTrackModeViewHandle} */ (this.#view)._focusSceneInput();
        this.#gesture = {pointerId: event.pointerId, point, original: point.clone(), gizmo: Boolean(pointer)};
        this.#syncSceneInput();
        if (pointer) {
            /** @type {UCameraTrackModeGizmo} */ (this.#gizmo).updateMatrixWorld(true);
            /** @type {UCameraTrackModeGizmo} */ (this.#gizmo).pointerDown(pointer);
        }
        /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface.setPointerCapture(event.pointerId);
    }

    /**
     * 드래그할 점의 위치를 바꾸거나 기즈모(gizmo)의 적중 상태를 갱신합니다.
     *
     * @param {PointerEvent} event 포인터 이동 이벤트
     */
    #pointerMove(event) {
        const gesture = this.#gesture;
        if (!this.#isEditing()) return;
        if (!gesture) {
            this.#syncGizmo();
            const pointer = this.#gizmoPointer(event);
            if (pointer && /** @type {UCameraTrackModeGizmo} */ (this.#gizmo).enabled) {
                /** @type {UCameraTrackModeGizmo} */ (this.#gizmo).pointerHover(pointer);
                this.#app.drawWork(0.2);
            }
            return;
        }
        if (gesture.pointerId !== event.pointerId) return;
        if (gesture.gizmo) {
            const pointer = this.#gizmoPointer(event, -1);
            if (pointer) /** @type {UCameraTrackModeGizmo} */ (this.#gizmo).pointerMove(pointer);
            return;
        }
        if (!gesture.point) return;
        const next = this.#onPlane(event, gesture.original.z);
        if (next) this.#moveEditPoint(gesture.point, next);
    }

    /**
     * 편집 제스처를 완료하고 현재 도구에 따라 카메라 조작을 복원합니다. <br>
     * 위치가 바뀐 트랙 점은 실행 취소 기록에 추가하고, 삽입 도구에서는 누른 위치의 6 CSS 픽셀 이내에서 놓았을 때 삽입 위치를 검사합니다.
     *
     * @param {PointerEvent} event 캡처한 포인터의 해제 이벤트
     */
    #pointerUp(event) {
        const gesture = this.#gesture;
        if (!gesture || gesture.pointerId !== event.pointerId) return;
        this.#gesture = null;
        if (gesture.gizmo) /** @type {UCameraTrackModeGizmo} */ (this.#gizmo).pointerUp(null);
        if (/** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface.hasPointerCapture(event.pointerId)) /** @type {UCameraTrackModeViewHandle} */ (this.#view)._surface.releasePointerCapture(event.pointerId);
        this.#syncSceneInput();
        const {point: editedPoint, original} = gesture;
        if (editedPoint && this.#points.includes(editedPoint) && !editedPoint.equals(original)) {
            this.#recordTrackUndo(() => { editedPoint.copy(original); });
            this.#notify();
        }
        if (this.#tool === 'insert' && Math.hypot(event.clientX - /** @type {UCameraTrackModeInsertionGesture} */ (gesture).x, event.clientY - /** @type {UCameraTrackModeInsertionGesture} */ (gesture).y) <= POINT_CLICK_TOLERANCE) {
            this.#insertTrackPoint(event);
        }
    }

    /**
     * 장면이나 편집 평면과의 교차점에 추가 높이를 적용하여 트랙 끝에 점을 추가합니다.
     *
     * @param {PointerEvent} event 이동이나 취소 없이 완료한 캔버스 클릭의 포인터 해제 이벤트
     */
    #addDrawPoint(event) {
        const normalized = this.#normalized(event);
        if (!normalized) return;
        const hit = this.#app.closestPointAtPixel(normalized, false, true);
        const targetHeight = this.#app.getMapControl()?.target.z ?? 0;
        const point = hit ? new THREE.Vector3(hit.x, hit.y, hit.z) : this.#onPlane(event, targetHeight);
        if (!point) {
            this.#message = '장면이나 편집 평면이 보이는 위치를 선택해 주세요.';
            this.#notify();
            return;
        }
        point.z += this.#height;
        if (this.#points.length && point.distanceToSquared(this.#points[this.#points.length - 1]) < 1e-8) return;
        this.#addTrackPoint(point, this.#points.length);
    }

    /**
     * 포인터에서 선택한 트랙 구간에 중간 점을 삽입합니다.
     *
     * @param {PointerEvent} event 포인터 해제 이벤트
     */
    #insertTrackPoint(event) {
        if (typeof this.#hitEditMarker(event) === 'number') {
            this.#message = '기존 포인트 사이의 트랙 선을 클릭하세요.';
            this.#notify();
            return;
        }
        const progress = this.#hitTrack(event);
        if (progress === null) {
            this.#message = '트랙 선 가까이를 클릭해 중간 점을 삽입하세요.';
            this.#notify();
            return;
        }
        const curve = /** @type {NonNullable<UCameraTrackModePath['curve']>} */ (this.#curve);
        const indices = this.#curvePointIndices;
        let segment;
        if (curve instanceof THREE.CurvePath) {
            const distance = progress * this.#length;
            segment = curve.getCurveLengths().findIndex(end => distance <= end);
            if (segment < 0) segment = indices.length - 2;
        } else {
            // 호 길이 보간은 별도의 거리를 전달하지 않으면 진행률을 기준으로 합니다.
            const parameter = /** @type {import('three').CatmullRomCurve3 & {getUtoTmapping: (u: number) => number}} */ (curve).getUtoTmapping(progress);
            segment = Math.min(indices.length - 2, Math.floor(parameter * (indices.length - 1)));
        }
        const point = this.#samplePoint(progress);
        const index = indices[segment + 1];
        if (point.distanceToSquared(this.#points[indices[segment]]) <= 1e-8 || point.distanceToSquared(this.#points[index]) <= 1e-8) {
            this.#message = '기존 포인트 사이의 트랙 선을 클릭하세요.';
            this.#notify();
            return;
        }
        this.#addTrackPoint(point, index);
    }

    /**
     * 지정 위치에 점을 추가하고 구간 속도와 정차 설정을 유지합니다.
     *
     * @param {import('three').Vector3} point 추가할 트랙 점
     * @param {number} index 새 점을 넣을 배열 인덱스
     */
    #addTrackPoint(point, index) {
        const points = this.#points.slice();
        points.splice(index, 0, point);
        const segmentSpeeds = this.#segmentSpeeds.slice();
        const pointStops = this.#pointStops.slice();
        if (this.#points.length) {
            const speed = index > 0 && index < this.#points.length ? segmentSpeeds[index - 1] : null;
            segmentSpeeds.splice(Math.min(index, segmentSpeeds.length), 0, speed);
        }
        pointStops.splice(index, 0, 0);
        const prepared = this.#prepareEditedPath(points, segmentSpeeds, pointStops);
        if (!prepared) return;
        this.#recordTrackUndo(() => { this.#points.splice(index, 1); });
        this.#points = points;
        this.#segmentSpeeds = segmentSpeeds;
        this.#pointStops = pointStops;
        if (this.#tool === 'insert') this.#tool = 'edit';
        this.#message = '';
        this.#trackingPointSelected = false;
        this.#selectedLookAtKeyframe = null;
        this.#selectedIndex = index;
        this.#rebuild(prepared.path, prepared.profile);
    }

    /**
     * 편집 결과를 적용하기 전에 경로와 재생 계획을 계산합니다.
     *
     * @param {Array<import('three').Vector3>} points 편집한 트랙 점
     * @param {Array<number | null>} segmentSpeeds 구간 속도(m/s)이며 null이면 기본 속도
     * @param {Array<number>} pointStops 각 점의 정차 시간(초)
     * @param {boolean} [smooth] 별도로 지정할 곡선 보간 여부
     */
    #prepareEditedPath(points, segmentSpeeds, pointStops, smooth = this.#smooth) {
        try {
            const path = UCameraTrackMode.#makePath(points, smooth, this.#distanceBetweenMeters);
            return {path, profile: this.#motionProfileForPath(path, segmentSpeeds, pointStops)};
        } catch (error) {
            if (!(error instanceof RangeError)) throw error;
            this.#message = error.message;
            this.#notify();
            return null;
        }
    }

    /**
     * 진행 중인 포인터 입력을 취소하고 편집 중인 점을 시작 위치로 되돌립니다. <br>
     * 남은 포인터 캡처를 해제하고 현재 도구에 맞는 카메라 조작 상태를 다시 적용합니다.
     */
    #cancelGesture() {
        this.#drawGesture = null;
        const gesture = this.#gesture;
        if (!gesture) return;
        this.#gesture = null;
        if (gesture.gizmo) this.#gizmo?.pointerUp(null);
        if (gesture.point) this.#moveEditPoint(gesture.point, gesture.original);
        const surface = this.#view?._surface;
        if (surface?.hasPointerCapture(gesture.pointerId)) surface.releasePointerCapture(gesture.pointerId);
        this.#syncSceneInput();
    }

    /**
     * 시선 지점이나 트랙 점을 이동하고 관련 편집 상태를 갱신합니다.
     *
     * @param {import('three').Vector3} point 이동할 점
     * @param {import('three').Vector3Like} value 이동할 좌표
     */
    #moveEditPoint(point, value) {
        if (!(/** @type {Array<'x' | 'y' | 'z'>} */ (['x', 'y', 'z'])).every(axis => Number.isFinite(value[axis]))) return;
        point.copy(value);
        if (point === this.#editableTrackingPoint()) {
            this.#updateCamera();
            this.#notify();
        } else this.#rebuild();
    }

    /**
     * 포인터 위치를 렌더 캔버스의 정규화 화면 좌표로 바꿉니다.
     *
     * @param {Pick<PointerEvent, 'clientX' | 'clientY'>} event 화면 위치
     */
    #normalized(event) {
        const rect = this.#app.getCanvas().getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        return {normalizedX: (event.clientX - rect.left) / rect.width * 2 - 1,
            normalizedY: -(event.clientY - rect.top) / rect.height * 2 + 1};
    }

    /**
     * 포인터 광선과 지정 높이의 편집 평면이 만나는 점을 찾습니다.
     *
     * @param {Pick<PointerEvent, 'clientX' | 'clientY'>} event 화면 위치
     * @param {number} z 교차를 검사할 평면의 높이
     */
    #onPlane(event, z) {
        const normalized = this.#normalized(event);
        if (!normalized) return null;
        const camera = this.#app.getCamera();
        camera.updateMatrixWorld();
        this.#raycaster.setFromCamera(new THREE.Vector2(normalized.normalizedX, normalized.normalizedY), camera);
        this.#plane.constant = -z;
        return this.#raycaster.ray.intersectPlane(this.#plane, new THREE.Vector3());
    }

    /**
     * 포인터에 맞은 트랙 점과 고정 시선 지점 중 장면 표면에 가리지 않은 가장 가까운 표식을 찾습니다.
     *
     * @param {PointerEvent} event 표식을 검사할 화면 위치를 가진 포인터 이벤트
     * @returns {number | 'tracking' | null} 트랙 점 인덱스, 고정 시선 지점 식별값 또는 맞은 표식이 없을 때 null
     */
    #hitEditMarker(event) {
        const normalized = this.#normalized(event);
        if (!normalized) return null;
        const markers = [this.#trackingMarker, /** @type {UCameraTrackModePointMesh} */ (this.#trackPointMesh)].filter(marker => marker.visible);
        if (!markers.length) return null;
        const camera = this.#app.getCamera();
        camera.updateMatrixWorld();
        for (const marker of markers) marker.updateWorldMatrix(true, false);
        this.#raycaster.setFromCamera(new THREE.Vector2(normalized.normalizedX, normalized.normalizedY), camera);
        /** @type {number | 'tracking' | null} */
        let picked = null;
        let distance = Infinity;
        for (const hit of this.#raycaster.intersectObjects(markers, false)) {
            const target = hit.object === this.#trackingMarker ? 'tracking' : /** @type {number} */ (hit.instanceId);
            if (target !== 'tracking' && !this.#points[target]) continue;
            const point = this.#worldHitPoint(hit);
            if (!point) continue;
            const depth = this.#screen.copy(point).project(camera).z;
            const next = this.#raycaster.ray.origin.distanceTo(point);
            if (depth >= -1 && depth <= 1 && next < distance) {
                picked = target;
                distance = next;
            }
        }
        if (picked === null) return null;
        const blocked = this.#trackingSurfaceHits(normalized, false).some(hit => {
            const materials = /** @type {import('three').Object3D & Partial<{material: import('three').Material | Array<import('three').Material>}>} */ (hit.object).material;
            const material = Array.isArray(materials) ? materials[hit.face?.materialIndex ?? 0] : materials;
            if (!material?.visible || !material.depthWrite || (material.transparent && material.opacity < 1)) return false;
            const point = this.#worldHitPoint(hit);
            return point && this.#screen.copy(point).project(camera).z >= -1
                && this.#raycaster.ray.origin.distanceTo(point) < distance;
        });
        return blocked ? null : picked;
    }

    /**
     * 화면에서 트랙 선과 12 CSS 픽셀 이내인 중간 점 삽입 지점의 진행률을 찾습니다.
     *
     * @param {PointerEvent} event 편집 영역의 포인터 입력
     * @returns {number | null} 0 이상 1 이하의 진행률이며 클릭 범위 밖이면 null
     */
    #hitTrack(event) {
        if (!this.#curve || this.#length <= 1e-6) return null;
        const rect = this.#app.getCanvas().getBoundingClientRect();
        const camera = this.#app.getCamera();
        camera.updateMatrixWorld();
        let previous = null;
        let selected = null;
        let nearest = 12 * 12;
        let nearestDepth = Infinity;
        // 거리 표의 곡선 표본과 직선 코너를 화면에 투영하여 확대율에 무관한 클릭 범위를 사용합니다.
        for (const sample of this.#distanceSamples) {
            const point = this.#samplePoint(sample.progress);
            const viewDepth = -this.#screen.copy(point).applyMatrix4(camera.matrixWorldInverse).z;
            point.project(camera);
            const current = {x: rect.left + (point.x + 1) * rect.width / 2,
                y: rect.top + (1 - point.y) * rect.height / 2, progress: sample.progress, viewDepth,
                visible: point.z >= -1 && point.z <= 1 && Number.isFinite(point.x) && Number.isFinite(point.y)};
            if (previous?.visible && current.visible) {
                const dx = current.x - previous.x, dy = current.y - previous.y;
                const lengthSquared = dx * dx + dy * dy;
                const fraction = lengthSquared === 0 ? 0 : THREE.MathUtils.clamp(
                    ((event.clientX - previous.x) * dx + (event.clientY - previous.y) * dy) / lengthSquared, 0, 1);
                const distance = (event.clientX - previous.x - dx * fraction) ** 2 + (event.clientY - previous.y - dy * fraction) ** 2;
                if (distance <= nearest) {
                    // 원근 투영 후의 선분 비율을 월드 선분 비율로 되돌립니다.
                    const worldFraction = camera.isPerspectiveCamera && previous.viewDepth > 0 && viewDepth > 0
                        ? fraction * previous.viewDepth / THREE.MathUtils.lerp(viewDepth, previous.viewDepth, fraction) : fraction;
                    const depth = THREE.MathUtils.lerp(previous.viewDepth, viewDepth, worldFraction);
                    if (distance < nearest || depth < nearestDepth) {
                        nearest = distance;
                        nearestDepth = depth;
                        selected = THREE.MathUtils.lerp(previous.progress, current.progress, worldFraction);
                    }
                }
            }
            previous = current;
        }
        return selected;
    }

    /**
     * 이전 선 버퍼를 해제하고 새 점들로 선 버퍼를 만듭니다.
     *
     * @param {import('three').Line} object 새 버퍼를 적용할 렌더링 선
     * @param {Array<import('three').Vector3>} points 선의 점
     */
    #setGeometry(object, points) {
        object.geometry.dispose();
        object.geometry = new THREE.BufferGeometry().setFromPoints(points);
    }

    /**
     * 대상 경로의 구간 속도와 정차 시간을 재생 계획에 반영합니다.
     *
     * @param {UCameraTrackModePath} path 재생 계획을 계산할 경로
     * @param {Array<number | null>} [segmentSpeeds] 별도로 지정할 구간 속도(m/s)
     * @param {Array<number>} [pointStops] 별도로 지정할 정차 시간(초)
     */
    #motionProfileForPath(path, segmentSpeeds = this.#segmentSpeeds, pointStops = this.#pointStops) {
        const speed = this.#timingMode === 'speed' ? this.#speed : path.distance / this.#duration;
        return INTERNAL.buildMotionProfile(path.pointProgresses,
            progress => UCameraTrackMode.#distanceAlongSamples(progress, path.distanceSamples, path.distance), segmentSpeeds, pointStops, speed);
    }

    /**
     * 편집한 경로에 표시 자원과 재생 설정을 맞춥니다.
     *
     * @param {UCameraTrackModePath} [path] 재사용할 경로 계산 결과
     * @param {UCameraTrackModeMotionProfile | null} [preparedProfile] 미리 계산한 재생 계획이며 null이면 계획 없음
     */
    #rebuild(path = UCameraTrackMode.#makePath(this.#points, this.#smooth, this.#distanceBetweenMeters), preparedProfile = undefined) {
        const profile = preparedProfile === undefined ? this.#motionProfileForPath(path) : preparedProfile;
        this.#group.position.copy(path.origin);
        // 월드 좌표의 큰 XY를 Float32에 직접 저장하지 않아 가까운 점도 구분합니다.
        this.#curve = path.curve;
        this.#length = path.length;
        this.#distance = path.distance;
        this.#distanceSamples = path.distanceSamples;
        this.#curvePointIndices = path.curvePointIndices;
        this.#pointProgresses = path.pointProgresses;
        this.#updateCurveReversals(path);
        if (this.#tool === 'insert' && this.#length <= 1e-6) this.#tool = 'edit';
        this.#syncTiming(profile);
        const samples = this.#curve && !(this.#curve instanceof THREE.CurvePath)
            ? this.#curve.getSpacedPoints(Math.min(2048, Math.max(32, this.#curve.points.length * 32))) : path.local;
        this.#setGeometry(this.#line, samples);
        this.#line.visible = this.#length > 0;
        this.#syncTrackPointMesh(path);
        this.#updateSelection();
        this.#updateCamera();
        this.#notify();
    }

    /**
     * 부드러운 곡선과 거의 같은 선을 되짚는 경로를 구분하여 되돌림 위치를 기록합니다.
     *
     * @param {UCameraTrackModePath} path 새 경로
     */
    #updateCurveReversals(path) {
        this.#curveReversalProgresses = [];
        if (!(path.curve instanceof THREE.CatmullRomCurve3)) return;

        const points = path.curve.points;
        const incoming = new THREE.Vector3();
        const outgoing = new THREE.Vector3();
        for (let i = 1; i < points.length - 1; i++) {
            incoming.subVectors(points[i], points[i - 1]).normalize();
            outgoing.subVectors(points[i + 1], points[i]).normalize();
            if (incoming.dot(outgoing) <= CURVE_REVERSAL_DOT) {
                this.#curveReversalProgresses.push(path.pointProgresses[path.curvePointIndices[i]]);
            }
        }
    }

    /**
     * 트랙의 점을 메시 인스턴스와 동기화합니다.
     *
     * @param {UCameraTrackModePath} path 갱신할 트랙의 원점과 편집점 위치
     */
    #syncTrackPointMesh(path) {
        const mesh = /** @type {UCameraTrackModePointMesh & {setInstancesArrayCount: (count: number) => UCameraTrackModePointMesh}} */ (this.#trackPointMesh);
        const {origin, local} = path;
        const previousCount = mesh.instancesCount;
        const count = local.length;
        // 활성 ID를 트랙 배열과 같은 0부터의 연속 범위로 유지합니다.
        for (let id = count; id < previousCount; id++) mesh.setActiveAndVisibilityAt(id, false);
        mesh.setInstancesArrayCount(count);
        for (let id = previousCount; id < count; id++) mesh.addInstance(id, instance => { instance.color = TRACK_POINT_COLOR; });
        mesh.position.copy(origin);
        mesh.visible = !this.#preview && count > 0;
        if (count === 0) {
            this.#trackPointRadius = null;
            return;
        }
        this.#trackPointRadius ??= this.#worldMarkerRadius(this.#points[0]) * 0.5;
        const radius = this.#trackPointRadius * (this.#pointSize / 100);
        mesh.updateInstances((/** @type {import('@InstancedMeshExtension/core/InstancedEntity').InstancedEntity} */ instance, /** @type {number} */ id) => {
            instance.position.copy(local[id]);
            instance.scale.setScalar(radius);
        });
        mesh.boundingSphere = null;
    }

    #updateSelection() {
        const selected = this.#selectedIndex;
        const previous = this.#coloredPointIndex;
        if (selected !== previous) {
            if (this.#points[previous]) (/** @type {UCameraTrackModePointMesh} */ (this.#trackPointMesh)).setColorAt(previous, TRACK_POINT_COLOR);
            if (this.#points[selected]) (/** @type {UCameraTrackModePointMesh} */ (this.#trackPointMesh)).setColorAt(selected, SELECTED_TRACK_POINT_COLOR);
            this.#coloredPointIndex = selected;
        }
        this.#syncGizmo();
        this.#app.drawWork(0.2);
    }

    /**
     * 현재 트랙 진행률에서 촬영 카메라의 위치와 자세를 계산합니다.
     */
    #updateCamera() {
        this.#marker.visible = this.#points.length > 0;
        if (!this.#points.length) return;
        const hasPath = this.#curve !== null && this.#length > 1e-6;
        const {position} = this._camera;
        position.copy(hasPath ? this.#samplePoint(this.#progress) : this.#points[0]);
        const {x, y, z} = this.#positionOffset;
        const hasPositionOffset = x !== 0 || y !== 0 || z !== 0;
        if (hasPositionOffset && this.#positionOffsetSpace === 'local') {
            this.#orientAtProgress(hasPath, this.#unshiftedRotation, false);
            this.#baseRotation.copy(this.#unshiftedRotation);
        }
        if (hasPositionOffset) this.#addPositionOffset(position, this.#unshiftedRotation);
        this.#orientAtProgress(hasPath, this.#baseRotation, hasPositionOffset);
        if (!hasPositionOffset) this.#unshiftedRotation.copy(this.#baseRotation);
        this._camera.quaternion.copy(this.#baseRotation).multiply(this.#offsetRotation);
        this._camera.updateMatrixWorld();
        this.#marker.position.copy(this._camera.position).sub(this.#group.position);
        this.#marker.quaternion.copy(this._camera.quaternion);
        this.#scaleMarker();
    }

    /**
     * @param {import('three').Vector3} position 이동량을 더할 월드 위치
     * @param {import('three').Quaternion} baseRotation 위치를 이동하기 전의 시선 또는 경로 자세
     */
    #addPositionOffset(position, baseRotation) {
        if (this.#positionOffsetSpace === 'world') {
            position.add(this.#positionOffset);
            return;
        }
        this.#offsetBasis.copy(baseRotation).multiply(this.#offsetRotation);
        position.add(this.#offsetVector.copy(this.#positionOffset).applyQuaternion(this.#offsetBasis));
    }

    /**
     * 시작 진행률이 늦은 구간의 우선순위를 적용하여 시선 대상 간의 전환 범위를 준비합니다.
     *
     * @param {Array<CameraTrackLookAtKeyframe>} keyframes 시작 진행률 순으로 정렬한 시선 설정
     */
    #setLookAtKeyframes(keyframes) {
        this.#lookAtKeyframes = keyframes;
        this.#lookAtTransitions.length = 0;
        const ranges = [];
        /** @type {Set<number>} */
        const boundaries = new Set();
        for (const keyframe of keyframes) {
            const {progress, endProgress} = keyframe;
            if (endProgress === undefined) continue;
            ranges.push(keyframe);
            boundaries.add(progress);
            boundaries.add(endProgress);
        }
        if (ranges.length < 2) return;

        /** @type {Array<CameraTrackLookAtKeyframe>} */
        const active = [];
        const spans = [];
        let nextRange = 0;
        let current;
        let start = 0;
        for (const boundary of [...boundaries].sort((a, b) => a - b)) {
            const starting = ranges[nextRange];
            if (starting?.progress === boundary) {
                active.push(starting);
                nextRange++;
            }
            // 뒤에 시작한 구간이 끝난 뒤에도 앞서 시작한 구간이 유효하면 다시 그 목표를 사용합니다.
            while ((active[active.length - 1]?.endProgress ?? Infinity) <= boundary) active.pop();
            const next = active[active.length - 1];
            if (next === current) continue;
            if (current) spans.push({start, end: boundary, range: current});
            current = next;
            start = boundary;
        }
        const blendLength = this.#lookAtBlendPercent / 100;
        const maxDirectGap = Math.min(LOOK_AT_MAX_DIRECT_GAP, blendLength);
        for (let index = 1; index < spans.length; index++) {
            const from = spans[index - 1];
            const to = spans[index];
            const gap = to.start - from.end;
            if (gap > maxDirectGap) continue;
            const padding = (blendLength - gap) / 2;
            this.#lookAtTransitions.push({
                start: from.end - Math.min(padding, (from.end - from.start) / 2),
                end: to.start + Math.min(padding, (to.end - to.start) / 2),
                from: from.range,
                to: to.range
            });
        }
    }

    /**
     * 시선 구간 내부의 목표 자세와 구간 바깥의 전환 자세를 계산합니다.
     *
     * @param {boolean} hasPath 트랙에 유효한 길이의 경로가 있는지 여부
     * @param {import('three').Quaternion} quaternion 시선 또는 경로 자세를 기록할 곳
     * @param {boolean} applyPositionOffset 시선 키프레임의 위치에 오프셋을 반영할지 여부
     */
    #orientAtProgress(hasPath, quaternion, applyPositionOffset) {
        const {position} = this._camera;
        const progress = this.#progress;
        const blendLength = this.#lookAtBlendPercent / 100;
        if (hasPath) {
            const transition = this.#lookAtTransitions.find(({start, end}) => start < end && start <= progress && progress <= end);
            if (transition) {
                const {start, end, from, to} = transition;
                const fromRotation = this.#lookAtPathRotation;
                const toRotation = this.#lookAtTargetRotation;
                if (this.#sampleLookAtRotation(start, from.target, applyPositionOffset, fromRotation) &&
                    this.#sampleLookAtRotation(end, to.target, applyPositionOffset, toRotation)) {
                    // 고정된 양 끝 자세로 회전 방향을 정하고, 경계에 가까울수록 목표 추적의 움직임을 이어받습니다.
                    const transitionProgress = (progress - start) / (end - start);
                    quaternion.copy(fromRotation).slerp(toRotation, THREE.MathUtils.smoothstep(transitionProgress, 0, 1));
                    const trackingWeight = THREE.MathUtils.smoothstep(Math.abs(2 * transitionProgress - 1), 0, 1);
                    if (transitionProgress <= 0.5) {
                        this.#applyLookAtMotion(from.target, fromRotation, trackingWeight, quaternion);
                    } else {
                        this.#applyLookAtMotion(to.target, toRotation, trackingWeight, quaternion);
                    }
                    return;
                }
            }
        }
        let range;
        let previousRange;
        let previousEnd = 0;
        let nextRange;
        let previous;
        let next;
        for (const keyframe of this.#lookAtKeyframes) {
            const {progress: start, endProgress} = keyframe;
            // 현재 위치에서 전환 최대 폭의 두 배보다 먼 구간은 이전 구간의 전환 폭도 제한할 수 없습니다.
            if (next && (nextRange || start > progress + 2 * blendLength)) break;
            if (endProgress !== undefined) {
                // 시작 진행률 순서로 순회하여 겹치는 구간에서는 마지막으로 시작한 대상을 사용합니다.
                if (start > progress) nextRange ??= keyframe;
                else if (progress <= endProgress) range = keyframe;
                else if (endProgress >= previousEnd) {
                    previousRange = keyframe;
                    previousEnd = endProgress;
                }
            } else if (start < progress) {
                previous = keyframe;
            } else {
                next ??= keyframe;
            }
        }
        if (hasPath && range && this.#lookAtRotation(position, range.target, quaternion)) return;
        this.#orientPointOrPath(hasPath, quaternion, applyPositionOffset, previous, next);
        if (!hasPath || range || (!previousRange && !nextRange)) return;

        const nextStart = nextRange?.progress ?? 1;
        const distanceFromPrevious = progress - previousEnd;
        const distanceToNext = nextStart - progress;
        const usePrevious = previousRange && (!nextRange || distanceFromPrevious <= distanceToNext);
        const adjacent = usePrevious ? previousRange : nextRange;
        const distance = usePrevious ? distanceFromPrevious : distanceToNext;
        // 서로 마주 보는 전환은 두 구간 사이의 중간 위치에서 각자 기본 자세로 돌아옵니다.
        const available = nextStart - previousEnd;
        const radius = Math.min(blendLength, previousRange && nextRange ? available / 2 : available);
        if (!adjacent || distance >= radius) return;
        const weight = 1 - THREE.MathUtils.smoothstep(distance, 0, radius);
        const boundary = usePrevious ? previousEnd : nextStart;
        // 전환 중간에 보간 방식이 바뀌지 않도록 전환 범위 전체에 영향을 줄 수 있는 시선 지점을 확인합니다.
        const pointReach = radius + blendLength;
        const hasNearbyPoint = (previous && Math.abs(previous.progress - boundary) < pointReach) ||
            (next && Math.abs(next.progress - boundary) < pointReach);
        if (!hasNearbyPoint && !this.#fixedTrackingPoint) {
            this.#applyLookAtKeyframe(boundary, adjacent.target, weight, applyPositionOffset, quaternion, true);
        } else if (this.#lookAtRotation(position, adjacent.target, this.#lookAtTargetRotation)) {
            quaternion.slerp(this.#lookAtTargetRotation, weight);
        }
    }

    /**
     * 시선 구간 밖에서 사용할 기존 시선 지점·고정 시선·경로 자세를 계산합니다.
     *
     * @param {boolean} hasPath 트랙에 유효한 길이의 경로가 있는지 여부
     * @param {import('three').Quaternion} quaternion 시선 또는 경로 자세를 기록할 곳
     * @param {boolean} applyPositionOffset 시선 지점 위치에 오프셋을 반영할지 여부
     * @param {CameraTrackLookAtKeyframe | undefined} previous 현재 진행률보다 앞선 가장 가까운 시선 지점
     * @param {CameraTrackLookAtKeyframe | undefined} next 현재 진행률 이상인 첫 시선 지점
     */
    #orientPointOrPath(hasPath, quaternion, applyPositionOffset, previous, next) {
        const {position} = this._camera;
        const progress = this.#progress;
        const keyframe = previous && (!next || progress < (previous.progress + next.progress) / 2) ? previous : next;
        if (!keyframe) {
            if (this.#fixedTrackingPoint && this.#lookAtRotation(position, this.#fixedTrackingPoint, quaternion)) return;
            if (hasPath) this.#orientAlongPath(progress, quaternion);
            return;
        }
        if (!hasPath) {
            this.#lookAtRotation(position, (next ?? keyframe).target, quaternion);
            return;
        }

        this.#orientAlongPath(progress, quaternion);
        const distance = Math.abs(progress - keyframe.progress);
        let weight = 1;
        if (distance > 0) {
            const before = progress < keyframe.progress;
            const neighbor = before ? previous : next;
            // 가까운 두 시선 사이에서도 경로 방향으로 돌아올 수 있도록 전환 구간을 겹치지 않게 합니다.
            const available = neighbor ? Math.abs(neighbor.progress - keyframe.progress) / 2
                : before ? keyframe.progress : 1 - keyframe.progress;
            const radius = Math.min(this.#lookAtBlendPercent / 100, available);
            if (distance >= radius) return;
            weight = 1 - THREE.MathUtils.smoothstep(distance, 0, radius);
        }
        this.#applyLookAtKeyframe(keyframe.progress, keyframe.target, weight, applyPositionOffset, quaternion);
    }

    /**
     * 기준 진행률에서 정한 상대 회전을 현재 경로 자세에 반영합니다.
     *
     * @param {number} referenceProgress 상대 회전을 구할 시선 지점 또는 구간 경계의 진행률
     * @param {import('three').Vector3} target 시선의 월드 목표 좌표
     * @param {number} weight 0 이상 1 이하의 전환 비율
     * @param {boolean} applyPositionOffset 키프레임 위치에 오프셋을 반영할지 여부
     * @param {import('three').Quaternion} quaternion 시선 보정을 적용할 현재 경로 자세
     * @param {boolean} [followTarget=false] 시선 구간 경계에서 현재 목표 추적의 회전을 이어받을지 여부
     */
    #applyLookAtKeyframe(referenceProgress, target, weight, applyPositionOffset, quaternion, followTarget = false) {
        const pathRotation = this.#lookAtPathRotation;
        const targetRotation = this.#lookAtTargetRotation;
        if (!this.#sampleLookAtRotation(referenceProgress, target, applyPositionOffset, targetRotation)) return;
        this.#orientAlongPath(referenceProgress, pathRotation);
        // 대상이 카메라 뒤를 지나더라도 기준 진행률의 자세로 회전 방향을 정합니다.
        targetRotation.premultiply(pathRotation.invert());
        if (followTarget) this.#lookAtTrackingReference.copy(quaternion).multiply(targetRotation);
        quaternion.multiply(pathRotation.identity().slerp(targetRotation, weight));
        if (followTarget) this.#applyLookAtMotion(target, this.#lookAtTrackingReference, weight, quaternion);
    }

    /**
     * 현재 위치에서 대상을 따라가는 움직임을 기준 자세에 대한 상대 회전으로 보간 자세에 더합니다.
     *
     * @param {import('three').Vector3} target 시선의 월드 목표 좌표
     * @param {import('three').Quaternion} referenceRotation 상대 회전 계산에 재사용할 기준 자세
     * @param {number} weight 0 이상 1 이하의 추적 가중치
     * @param {import('three').Quaternion} quaternion 상대 회전을 더할 보간 자세
     */
    #applyLookAtMotion(target, referenceRotation, weight, quaternion) {
        const liveRotation = this.#lookAtLiveRotation;
        if (weight <= 0 || !this.#lookAtRotation(this._camera.position, target, liveRotation)) return;
        // 보정 각도가 180도에 가까워지면 최단 회전 방향이 뒤집히기 전에 보정량을 줄입니다.
        const alignment = Math.abs(referenceRotation.dot(liveRotation));
        const trackingWeight = weight * THREE.MathUtils.smoothstep(alignment, 0, 0.5);
        liveRotation.premultiply(referenceRotation.invert());
        quaternion.multiply(referenceRotation.identity().slerp(liveRotation, trackingWeight));
    }

    /**
     * 전환의 기준점에서 카메라 위치와 위치 오프셋을 사용해 목표를 향하는 자세를 구합니다.
     *
     * @param {number} progress 자세를 샘플링할 진행률
     * @param {import('three').Vector3} target 시선의 월드 목표 좌표
     * @param {boolean} applyPositionOffset 샘플링 위치에 위치 오프셋을 반영할지 여부
     * @param {import('three').Quaternion} rotation 목표 자세를 기록할 곳
     * @returns {boolean} 목표를 향하는 자세를 계산했는지 여부
     */
    #sampleLookAtRotation(progress, target, applyPositionOffset, rotation) {
        const position = this.#samplePoint(progress);
        if (applyPositionOffset) {
            if (this.#positionOffsetSpace === 'local' && !this.#lookAtRotation(position, target, rotation)) {
                this.#orientAlongPath(progress, rotation);
            }
            this.#addPositionOffset(position, rotation);
        }
        return this.#lookAtRotation(position, target, rotation);
    }

    /**
     * @param {import('three').Vector3} position 카메라 위치
     * @param {import('three').Vector3} target 바라볼 월드 좌표
     * @param {import('three').Quaternion} rotation 계산 결과
     */
    #lookAtRotation(position, target, rotation) {
        const distanceSquared = position.distanceToSquared(target);
        if (!Number.isFinite(distanceSquared) || distanceSquared <= 1e-12) return false;
        this.#rotationMatrix.lookAt(position, target, this._camera.up);
        rotation.setFromRotationMatrix(this.#rotationMatrix);
        return true;
    }

    /**
     * @param {number} progress 트랙 진행률
     * @param {import('three').Quaternion} quaternion 계산 결과
     */
    #orientAlongPath(progress, quaternion) {
        // 경로가 있는 경우에만 #updateCamera가 방향을 적용합니다.
        const path = /** @type {NonNullable<UCameraTrackModePath['curve']>} */ (this.#curve);
        const direction = this.#direction;
        if (!(path instanceof THREE.CurvePath)) {
            this.#orientAlongCurve(path, progress, quaternion);
            return;
        }

        const ends = path.getCurveLengths();
        const distance = progress * this.#length;
        const segment = ends.findIndex(end => distance <= end);
        const start = ends[segment - 1] ?? 0;
        const end = ends[segment];
        const corner = distance - start < end - distance ? segment - 1 : segment;
        if (corner >= 0 && corner + 1 < ends.length) {
            const at = ends[corner];
            const before = at - (ends[corner - 1] ?? 0);
            const after = ends[corner + 1] - at;
            // 각 선분의 절반까지만 사용해 가까운 코너들의 회전 구간이 겹치지 않게 합니다.
            const radius = Math.min(this.#length * TURN_RADIUS, before / 2, after / 2);
            const offset = distance - at;
            if (Math.abs(offset) < radius) {
                this.#setDirectionRotation(path.curves[corner].getTangent(0, direction), quaternion);
                this.#setDirectionRotation(path.curves[corner + 1].getTangent(0, direction), this.#nextRotation);
                quaternion.slerp(this.#nextRotation, THREE.MathUtils.smoothstep(offset, -radius, radius));
                return;
            }
        }
        this.#setDirectionRotation(path.curves[segment].getTangent(0, direction), quaternion);
    }

    /**
     * 현재 곡선의 접선을 사용하고 급반전 구간에서는 회전을 완화합니다.
     *
     * @param {import('three').CatmullRomCurve3} path 곡선 트랙
     * @param {number} progress 0 이상 1 이하의 호 길이 진행률
     * @param {import('three').Quaternion} quaternion 계산 결과
     */
    #orientAlongCurve(path, progress, quaternion) {
        const divisions = CURVE_ROTATION_DIVISIONS;
        const direction = path.getTangentAt(progress, this.#direction);
        const tangentLengthSquared = direction.lengthSq();
        const hasTangent = Number.isFinite(tangentLengthSquared) && tangentLengthSquared > 0;
        let distanceToReversal = Infinity;
        for (const reversal of this.#curveReversalProgresses) {
            distanceToReversal = Math.min(distanceToReversal, Math.abs(progress - reversal));
        }
        const smoothing = hasTangent ? 1 - THREE.MathUtils.smoothstep(distanceToReversal, 1 / divisions, 2 / divisions) : 1;
        if (smoothing < 1) this.#setDirectionRotation(direction, quaternion);
        if (smoothing === 0) return;

        const scaled = progress * divisions;
        const segment = Math.min(divisions - 1, Math.floor(scaled));
        const fraction = scaled - segment;
        for (let i = 0; i < this.#curveRotations.length; i++) {
            const sample = THREE.MathUtils.clamp((segment + i - 1) / divisions, 0, 1);
            path.getTangentAt(sample, direction);
            if (direction.lengthSq() === 0) {
                const after = Math.min(1, sample + 0.001);
                direction.subVectors(path.getPointAt(after), path.getPointAt(Math.max(0, after - 0.001)));
            }
            this.#setDirectionRotation(direction, this.#curveRotations[i]);
        }
        const [first, second, third, fourth] = this.#curveRotations;
        // 급반전에서는 균일 3차 B-스플라인의 보간 순서를 slerp로 적용해 반대 방향의 상쇄를 피합니다.
        first.slerp(second, (fraction + 2) / 3);
        second.slerp(third, (fraction + 1) / 3);
        third.slerp(fourth, fraction / 3);
        first.slerp(second, (fraction + 1) / 2);
        second.slerp(third, fraction / 2);
        first.slerp(second, fraction);

        if (smoothing === 1) quaternion.copy(first);
        else quaternion.slerp(first, smoothing);
    }

    /**
     * 진행 방향과 카메라의 위쪽 축으로 회전 자세를 계산합니다.
     *
     * @param {import('three').Vector3} direction 트랙의 진행 방향
     * @param {import('three').Quaternion} quaternion 계산 결과를 기록할 회전 객체
     */
    #setDirectionRotation(direction, quaternion) {
        this.#rotationMatrix.lookAt(this.#rotationOrigin, direction, this._camera.up);
        quaternion.setFromRotationMatrix(this.#rotationMatrix);
    }

    #scaleMarker() {
        if (!this.#marker.visible) return;
        const main = this.#app.getCamera();
        const height = Math.max(1, this.#app.getCanvas().getBoundingClientRect().height);
        const span = main.isOrthographicCamera ?
            ((/** @type {import('three').OrthographicCamera} */ (main)).top - (/** @type {import('three').OrthographicCamera} */ (main)).bottom) / main.zoom :
            2 * main.position.distanceTo(this._camera.position) * Math.tan(THREE.MathUtils.degToRad((/** @type {import('three').PerspectiveCamera} */ (main)).fov / 2));
        this.#marker.scale.setScalar(Math.max(0.01, span / height * 14));
    }

    #syncCamera() {
        const main = this.#app.getCamera();
        if (main.type !== this._camera.type) {
            this._camera = main.clone();
            this._camera.name = 'CameraTrackCamera';
            this.#baseRotation.copy(this._camera.quaternion);
            this.#unshiftedRotation.copy(this._camera.quaternion);
            this.#updateCamera();
        }
        for (const key of /** @type {Array<'near' | 'far' | 'zoom' | 'fov' | 'aspect' | 'left' | 'right' | 'top' | 'bottom' | 'filmGauge' | 'filmOffset'>} */
            (['near', 'far', 'zoom', 'fov', 'aspect', 'left', 'right', 'top', 'bottom', 'filmGauge', 'filmOffset'])) {
            if (key in main) (/** @type {Partial<Record<typeof key, number>>} */ (this._camera))[key] =
                (/** @type {Partial<Record<typeof key, number>>} */ (main))[key];
        }
        this._camera.projectionMatrix.copy(main.projectionMatrix);
        this._camera.projectionMatrixInverse.copy(main.projectionMatrixInverse);
    }

    /**
     * 메인 화면의 최신 투영 방식과 크기를 반영한 트랙 카메라를 반환합니다.
     *
     * @returns {import('three').PerspectiveCamera | import('three').OrthographicCamera} 트랙 카메라
     */
    _getCamera() {
        this.#syncCamera();
        return this._camera;
    }

    #canPreview() {
        return Boolean(this.#curve) && this.#length > 1e-6 && (this.#timingMode === 'duration' || this.#distance > 1e-6);
    }

    /**
     * 편집 카메라 자세와 지도 타겟(target)을 보관하고 촬영 시점 미리보기를 시작합니다.
     *
     * @returns {boolean} 미리보기를 시작했거나 이미 진행 중인지 여부
     */
    #enterPreview() {
        if (!this.#canPreview()) {
            this.#message = '서로 다른 위치에 트랙 점을 두 개 이상 추가해 주세요.';
            return false;
        }
        if (this.#preview) return true;
        if (this.#tool === 'insert') this.#tool = 'edit';
        this.#stopMotion();
        const main = this.#app.getCamera();
        this.#preview = {camera: main, position: main.position.clone(), quaternion: main.quaternion.clone(),
            up: main.up.clone(), target: this.#app.getMapControl().target.clone()};
        this.#syncSceneInput();
        this.#group.visible = false;
        (/** @type {UCameraTrackModePointMesh} */ (this.#trackPointMesh)).visible = false;
        this.#trackingMarker.visible = false;
        this.#updateCamera();
        this.#applyCamera();
        return true;
    }

    /**
     * 미리보기가 사용 중인 메인 카메라에 촬영 위치와 자세를 복사하고 화면 갱신을 요청합니다.
     */
    #applyCamera() {
        const main = this.#app.getCamera();
        if (!this.#preview || main !== this.#preview.camera) return;
        main.position.copy(this._camera.position);
        main.quaternion.copy(this._camera.quaternion);
        main.up.copy(this._camera.up);
        main.updateMatrixWorld();
        this._camera.getWorldDirection(this.#direction);
        this.#app.getMapControl().target.copy(main.position).add(this.#direction.multiplyScalar(Math.max(1, this.#length / 100)));
        this.#app.drawWork(0.2);
        this.#app.updateData();
    }

    #leavePreview() {
        this.#stopRecording(!this._disposed || this.#cancelRecordingFinish !== null);
        this.#eventRevision++;
        this.#playing = false;
        this.#lastTime = null;
        const saved = this.#preview;
        if (!saved) return;
        this.#preview = null;
        const main = this.#app.getCamera();
        if (main === saved.camera) {
            main.position.copy(saved.position);
            main.quaternion.copy(saved.quaternion);
            main.up.copy(saved.up);
            main.updateMatrixWorld();
            this.#app.getMapControl().target.copy(saved.target);
        }
        this.#group.visible = true;
        (/** @type {UCameraTrackModePointMesh} */ (this.#trackPointMesh)).visible = this.#points.length > 0;
        this.#syncTrackingMarker();
        this.#syncSceneInput();
        this.#app.drawWork(0.2);
        this.#app.updateData();
    }

    /** 렌더 중지·재개 시 재생 위치는 유지하고 프레임 간 시간 차이를 초기화합니다. */
    _resetClock() {
        this.#lastTime = null;
    }

    /**
     * 카메라 변경 감지 전에 프레임 간 경과 시간으로 트랙 재생 진행률과 편집 표시를 갱신합니다. <br>
     * 구간별 속도나 정차가 설정되면 재생 시간을 이동 일정에서 샘플링하며, 그 외에는 전체 시간이나 실제 이동 거리를 기준으로 진행률을 계산합니다.
     *
     * @param {number} time 앱 RAF 시각(ms)
     */
    _update(time) {
        if (this._disposed || this.#emittingEvents) return;
        if (this.#preview && this.#app.getCamera() !== this.#preview.camera) {
            this.#leavePreview();
            this.#message = '카메라가 변경되어 미리보기를 종료했습니다.';
            this.#notify();
        }
        this.#syncCamera();
        if (this.#playing && !(/** @type {UCameraTrackModeViewHandle} */ (this.#view))._surface.ownerDocument.hidden) {
            const direction = this.#playbackDirection;
            const forward = direction === 1;
            const previous = this.#progress;
            const loopIndex = this.#eventLoopIndex;
            const startPending = this.#eventStartPending && previous === (forward ? 0 : 1);
            let loops = 0;
            if (this.#lastTime !== null) {
                const seconds = direction * Math.max(0, time - this.#lastTime) / 1000;
                const profile = this.#motionProfile;
                const elapsed = this.#motionElapsed + seconds;
                const next = profile ? elapsed / profile.duration : this.#timingMode === 'speed'
                    ? (this.#distanceAtProgress(previous) + this.#speed * seconds) / this.#distance
                    : previous + seconds / this.#duration;
                // 역방향은 0에 도착하는 순간 다음 회차의 끝점으로 이어집니다.
                const completedLoops = this.#loop ? (forward ? Math.floor(next) : Math.max(0, 1 - Math.ceil(next))) : 0;
                if (!Number.isFinite(next) || !Number.isSafeInteger(completedLoops)
                    || !Number.isSafeInteger(loopIndex + completedLoops)) {
                    this.#playing = false;
                    this.#lastTime = null;
                    this.#stopRecording();
                    this.#notify();
                    throw new RangeError('촬영 이동량이 수치 범위를 벗어났습니다. 속도를 낮추거나 재생 시간을 늘리십시오.');
                }
                loops = completedLoops;
                this.#eventLoopIndex += loops;
                if (!this.#loop && (forward ? next >= 1 : next <= 0)) this.#playing = false;
                if (profile) {
                    this.#motionElapsed = THREE.MathUtils.clamp(elapsed - direction * loops * profile.duration, 0, profile.duration);
                    this.#progress = INTERNAL.sampleMotionProfile(profile, this.#motionElapsed,
                        distance => this.#progressAtDistance(distance), direction).progress;
                } else {
                    const fraction = this.#loop ? (forward ? next % 1 : next + loops) : THREE.MathUtils.clamp(next, 0, 1);
                    this.#progress = this.#timingMode === 'speed' ? this.#progressAtDistance(fraction * this.#distance) : fraction;
                }
            }
            this.#eventStartPending = false;
            this.#lastTime = time;
            const revision = this.#eventRevision;
            this.#updateCamera();
            this.#applyCamera();
            if (!this.#playing && this.#view?._isRecording()) this.#finishRecordingAfterDraw();
            this.#notify(this.#playing);
            // 재생 위치를 먼저 확정하여 동기 콜백의 재진입이나 예외로 같은 구간을 다시 전달하지 않습니다.
            try {
                this.#emitCrossedEvents(previous, loops, startPending, direction, loopIndex, revision);
            } catch (error) {
                if (!this._disposed) {
                    this.#playing = false;
                    this.#lastTime = null;
                    this.#stopRecording();
                    this.#notify();
                }
                throw error;
            }
            if (!this.#eventTraversalValid(revision)) return;
        } else this.#lastTime = null;
        this.#syncGizmo();
        this.#scaleMarker();
        this.#orientTrackingMarker();
    }

    #orientTrackingMarker() {
        if (this.#trackingMarker.visible) this.#app.getCamera().getWorldQuaternion(this.#trackingMarker.quaternion);
    }

    #syncTrackingMarker() {
        const point = this.#editableTrackingPoint();
        this.#trackingMarker.visible = false;
        if (this.#preview || !point || ![point.x, point.y, point.z].every(value => Number.isFinite(Math.fround(value)))) return;
        if (point !== this.#trackingMarkerPoint) {
            this.#trackingMarkerPoint = point;
            this.#trackingMarkerRadius = this.#worldMarkerRadius(point);
        }
        this.#trackingMarker.scale.setScalar(this.#trackingMarkerRadius * (this.#pointSize / 100));
        this.#trackingMarker.position.copy(point);
        this.#trackingMarker.visible = true;
        this.#trackingMarker.material.color.set(this.#trackingPointSelected ? 0xffd27d : 0xe8b563);
        this.#orientTrackingMarker();
    }

    /** @param {boolean} [playbackOnly=false] 재생 프레임에서 진행 표시만 갱신할지 여부 */
    #notify(playbackOnly = false) {
        const profile = this.#motionProfile;
        const stopRemaining = this.#preview && profile ? INTERNAL.sampleMotionProfile(profile, this.#motionElapsed,
            distance => this.#progressAtDistance(distance), this.#playbackDirection).stopRemaining : 0;
        const playbackDuration = this._getDuration();
        const elapsed = profile ? this.#motionElapsed : this.#timingMode === 'speed'
            ? this.#distanceAtProgress(this.#progress) / this.#speed : this.#progress * this.#duration;
        if (playbackOnly) {
            // 재생 프레임에서 편집 목록과 설정 입력란을 다시 계산하는 비용을 피합니다.
            this.#view?._updatePlaybackProgress(this.#progress, elapsed, playbackDuration, stopRemaining);
            return;
        }
        this.#syncSceneInput();
        this.#syncGizmo();
        this.#syncTrackingMarker();
        this.#view?._update({tool: this.#tool, points: this.#points, pointProgresses: this.#pointProgresses, selectedIndex: this.#selectedIndex,
            duration: this.#duration, height: this.#height, pointSize: this.#pointSize, loop: this.#loop, smooth: this.#smooth,
            timingMode: this.#timingMode, speed: this._getSpeed(), distance: this.#distance,
            defaultSpeed: this.#speed, segmentSpeeds: this.#segmentSpeeds, pointStops: this.#pointStops,
            hasMotionProfile: Boolean(profile), playbackDuration, stopRemaining, elapsed,
            progress: this.#progress, previewing: Boolean(this.#preview), playing: this.#playing,
            playbackDirection: this.#playbackDirection,
            events: this._getEvents(),
            trackingPointSelected: this.#trackingPointSelected,
            lookAtBlendPercent: this.#lookAtBlendPercent,
            positionOffset: this.#positionOffset, positionOffsetSpace: this.#positionOffsetSpace, rotationOffset: this.#rotationOffset,
            lookAtKeyframes: this.#lookAtKeyframes, lookAtKeyframePicking: this.#trackingPointPicking?.progress ?? null,
            lookAtKeyframePickingEnd: this.#trackingPointPicking?.endProgress,
            selectedLookAtKeyframe: this.#selectedLookAtKeyframe?.progress ?? null,
            eventSelectionVersion: this.#eventSelectionVersion, eventPositionRevision: this.#eventPositionRevision,
            canInsertPoint: this.#length > 1e-6, canUndo: this.#trackUndo.length > 0,
            canPreview: this.#canPreview(), message: this.#message});
        this.#app.drawWork(0.2);
    }

    /** 진행 중인 녹화와 편집 자원을 정리하고 미리보기 전 시점을 복원합니다. */
    _dispose() {
        if (this._disposed) return;
        this._disposed = true;
        this.#cancelGesture();
        this.#fixedTrackingPoint = null;
        this.#lookAtKeyframes.length = 0;
        this.#lookAtTransitions.length = 0;
        this.#selectedLookAtKeyframe = null;
        this.#trackingMarkerPoint = null;
        this.#trackingPointPicking = null;
        this.#trackingPointSelected = false;
        this.#leavePreview();
        for (const remove of this.#listeners.splice(0)) remove();
        this.#setControls(true);
        this.#controls.clear();
        this.#suspendedControls.clear();
        this.#view?._dispose();
        this.#view = null;
        this.#gizmo?.detach();
        this.#gizmo?.removeFromParent();
        this.#gizmo?.dispose();
        this.#gizmo = null;
        this.#gizmoTarget.removeFromParent();
        this.#group.removeFromParent();
        this.#trackPointMesh?.removeFromParent();
        this.#trackPointMesh?.dispose();
        this.#trackingMarker.removeFromParent();
        this.#trackingMarker.geometry.dispose();
        this.#trackingMarker.material.dispose();
        this.#trackingMarkerTexture.dispose();
        for (const object of /** @type {Array<import('three').Line<import('three').BufferGeometry, import('three').LineBasicMaterial>>} */ (this.#group.children)) {
            object.geometry.dispose();
            object.material.dispose();
        }
        this.#group.clear();
        this.#trackUndo.length = 0;
        this.#points.length = 0;
        this.#segmentSpeeds = [];
        this.#pointStops = [];
        this.#pointProgresses = [];
        this.#motionProfile = null;
        this.#curve = null;
        this.#distanceSamples = [];
        this._clearEvents();
    }
}

export {UCameraTrackMode};
