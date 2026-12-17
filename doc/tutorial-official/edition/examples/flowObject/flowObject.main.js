const REPEAT_DELAY_MS = 500;
const FOCUS_DURATION_MS = 400;
const FOCUS_VIEW_HEIGHT = 120;
const WIRING_FILE_VERSION = 1;

/**
 * 기판 위 경로를 파이프 하나로 확정하고 금색 패드에서 흐름을 분기합니다.
 * UI와 기판의 공통 배치는 각각 UI Source와 Setup이 담당합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {object} 그리기·선택·재생·배선 파일 동작과 상태 구독
 */
export function initialize(context) {
    const app = context.app;
    const board = app.flowObjectBoard;
    const nodeManager = GeOnDT.node.U3dNodeManager.Instance;
    const vectorLayer = new GeOnDT.vector.U3dVectorLayer({name: 'flow-objects'});
    app.addLayer(vectorLayer);
    vectorLayer.show(true);
    const selector = new GeOnDT.select.U3dSelect({targetLayer: [vectorLayer.getName()]});
    app.addSelect(selector);
    const subscribers = new Set();
    const flowAppearance = new WeakMap();
    const visibleFlows = new WeakSet();
    const state = {mode: 'select', status: '정지', message: '', selected: null};
    let draft = null;
    let hovered = null;
    let padCount = 0;
    let pipeCount = 0;
    let disposed = false;
    let restoringWiring = false;
    let cancelFocus = null;
    const options = {
        app, tension: 0, flowType: 'COLOR_BAND', flowSpeed: 60,
        piperadius: 1.4, color: '#b37b4b', opacity: 1,
        flowStyle: {color: '#ffe58a', opacity: 1, softness: 0.05, bandLength: 14,
            bandNum: 5, bandGap: 12, autoNum: false, isWave: false, aroundRepeat: 1, arrowWidth: 3}
    };

    function notify(selectionRequested = false) {
        if (disposed || restoringWiring) return;
        app.setUpdateDate();
        for (const listener of subscribers) listener(selectionRequested);
    }
    function setStatus(text) { state.status = text; notify(); }
    function setMessage(text) { state.message = text; notify(); }
    function getGeometries() { return [...vectorLayer.getGeometries()]; }
    function getPipes() { return getGeometries().filter(geom => geom.isFlowPipe && geom.userData.linkId); }
    function findSelectableGeometry(uuid) {
        return getGeometries().find(geometry => geometry.uuid === uuid && geometry !== draft) ?? null;
    }
    function setHovered(adapter) {
        if (hovered === adapter) return;
        if (hovered && !hovered._disposed) board.setPadHovered(hovered, false);
        hovered = adapter;
        if (hovered) board.setPadHovered(hovered, true);
        app.drawWork(20);
    }
    function findPad(world) {
        let nearest = null;
        let distanceSquared = 100;
        for (const pad of getGeometries()) {
            const center = pad.userData.boardPoint;
            if (!center || pad._disposed) continue;
            const candidate = (center.x - world.x) ** 2 + (center.y - world.y) ** 2;
            if (candidate < distanceSquared) {
                nearest = pad;
                distanceSquared = candidate;
            }
        }
        return nearest;
    }
    function removeGeometry(geom) {
        if (!geom || geom._disposed) return;
        if (geom.isFlowPipe) geom.flowStop(true);
        vectorLayer.removeGeometry(geom);
        geom.dispose();
    }
    function cancelDraft() {
        const previous = draft;
        draft = null;
        if (previous) { previous.endPreviewPipe(); removeGeometry(previous); }
        setHovered(null);
        notify();
    }
    function removeAdapter(adapter, node) {
        if (!restoringWiring) player.stop();
        if (draft?.userData.waypoints.some(point => point.adapter === adapter)) cancelDraft();
        if (hovered === adapter) setHovered(null);
        if (state.selected === adapter) state.selected = null;
        for (const pipe of getPipes()) {
            if (pipe.userData.waypoints.some(point => point.adapter === adapter)) removeGeometry(pipe);
        }
        nodeManager.removeNode(node);
        delete adapter.userData.node;
        notify();
    }

    // @example-code:start flowObject.adapter
    function createPad(world, name = `pad_${++padCount}`) {
        const pad = board.addPad(vectorLayer, world, name);
        const node = nodeManager.addNode(pad, pad.uuid);
        pad.userData.boardPoint = world.clone();
        pad.userData.node = node;
        pad.once('dispose', () => removeAdapter(pad, node));
        app.drawWork(20);
        if (!restoringWiring) setMessage(`${name} 추가 완료`);
        return pad;
    }
    // @example-code:end flowObject.adapter

    function showPipeBody(pipe) {
        const {style} = pipe.getParam();
        // 종료 프레임의 흐름 영역도 몸통과 같은 색과 불투명도로 그립니다.
        pipe.setFlowOptions({flowStyle: {color: style.color, opacity: style.opcity}});
        visibleFlows.delete(pipe);
    }

    function createPipe(name) {
        const pipe = new GeOnDT.geom.U3dFlowPipe({...options, flowStyle: {...options.flowStyle}, name});
        flowAppearance.set(pipe, {color: options.flowStyle.color, opacity: options.flowStyle.opacity});
        pipe.setLoop(false);
        showPipeBody(pipe);
        pipe.userData.waypoints = [];
        pipe.userData.endpointNodes = [];
        vectorLayer.addGeometry(pipe);
        pipe.once('dispose', () => {
            if (pipe.userData.linkId) {
                if (!restoringWiring) player.stop();
                nodeManager.unregisterLink(pipe.userData.linkId);
                delete pipe.userData.linkId;
            }
            for (const node of pipe.userData.endpointNodes) nodeManager.removeNode(node);
            if (draft === pipe) draft = null;
            if (state.selected === pipe) state.selected = null;
            notify();
        });
        return pipe;
    }

    function appendPipePoint(pipe, world, adapter) {
        const waypoints = pipe.userData.waypoints;
        const previous = waypoints.at(-1);
        const point = (adapter?.userData.boardPoint ?? world).clone();
        const distance = previous ? previous.point.distanceTo(point) : 0;
        if (previous && distance <= 1e-4) return false;
        pipe.addWorldPosition(point.x, point.y, point.z);
        waypoints.push({point, adapter, distance: (previous?.distance ?? 0) + distance});
        return true;
    }

    /**
     * 기판 위의 빈 지점이나 패드 중심을 현재 파이프의 다음 경로점으로 추가합니다.
     *
     * @param {import('three').Vector3} world 클릭 위치의 월드 좌표
     * @param {import('@union3d/geometry/U3dAdaptedGeometry').U3dAdaptedGeometry | null} adapter 클릭 위치에서 감지한 패드
     */
    // @example-code:start flowObject.pipe
    function drawPipe(world, adapter) {
        setHovered(adapter);
        if (!draft) draft = createPipe(`flow_${++pipeCount}`);
        if (!appendPipePoint(draft, world, adapter)) return;
        app.drawWork(20);
        if (draft.userData.waypoints.length === 1) setMessage('지점을 클릭해 경로를 잇고 더블클릭으로 확정하십시오.');
    }

    function addEndpointNode(pipe, end) {
        const node = nodeManager.addNode(pipe, `${pipe.uuid}:${end}`);
        pipe.userData.endpointNodes.push(node);
        return node;
    }

    function registerPipe(pipe) {
        const data = pipe.userData;
        data.startAdapter = data.waypoints[0].adapter;
        data.endAdapter = data.waypoints.at(-1).adapter;
        const from = data.startAdapter?.userData.node ?? addEndpointNode(pipe, 'start');
        const end = data.endAdapter?.userData.node;
        const to = end && end !== from ? end : addEndpointNode(pipe, 'end');
        nodeManager.registerLink(from, to, pipe.uuid, {object: pipe});
        data.linkId = pipe.uuid;
        calculateCurrent(pipe);
    }

    function finishPipe(event) {
        const pipe = draft;
        if (!pipe || (event && !board.pick(event))) return false;
        const data = pipe.userData;
        const waypoints = data.waypoints;
        if (waypoints.length < 2 || !(pipe.getLength() > 0)) {
            setMessage('서로 다른 지점을 두 곳 이상 지정하십시오.');
            return false;
        }
        player.stop();
        pipe.endPreviewPipe();
        try {
            registerPipe(pipe);
        } catch (error) {
            cancelDraft();
            setMessage(error.message || String(error));
            return false;
        }
        draft = null;
        setHovered(null);
        app.drawWork(20);
        setMessage(`${pipe.name} 추가 완료`);
        return true;
    }
    // @example-code:end flowObject.pipe

    function loadSample() {
        if (getGeometries().length) return;

        const power = createPad(board.point(-108, 0), '전원 출력');
        power.setProperties({'전압': 5, '저항': 1});
        const junction = createPad(board.point(-20, -15), '칩 분기 패드');
        const upperLed = createPad(board.ledInputPoint(0), 'LED A 입력');
        const lowerLed = createPad(board.ledInputPoint(1), 'LED B 입력');

        const paths = [
            [power.userData.boardPoint, board.point(-90, 0), board.point(-90, -15), junction.userData.boardPoint],
            [junction.userData.boardPoint, board.point(54, -15), board.point(54, 68), upperLed.userData.boardPoint],
            [junction.userData.boardPoint, board.point(-20, -68), lowerLed.userData.boardPoint]
        ];
        for (const path of paths) {
            for (const point of path) drawPipe(point, findPad(point));
            if (!finishPipe()) return;
        }
        setMessage('시작을 누르면 전원에서 칩을 거쳐 LED 두 개로 흐름이 갈라집니다.');
    }

    /**
     * 기존 예제의 단일 구간 전류 계산값을 파이프 속성에 보관합니다.
     *
     * @param {object} pipe 확정한 흐름 파이프
     */
    function calculateCurrent(pipe) {
        const source = pipe.userData.startAdapter?.getProperties() || {};
        const voltage = Number(source['전압']);
        const resistance = Number(source['저항']);
        const length = pipe.getLength();
        const radius = pipe.getPipeRadius();
        if (!Number.isFinite(length) || length <= 0 || !Number.isFinite(radius) || radius <= 0) return;
        const wireResistance = 1.68e-8 * length / (Math.PI * radius * radius);
        if (!Number.isFinite(voltage) || !Number.isFinite(resistance) || resistance < 0) {
            pipe.setProperties({'파이프저항': wireResistance});
            return;
        }
        pipe.setProperties({'전류': voltage / (resistance + wireResistance),
            '파이프저항': wireResistance, '전압': voltage, '전원저항': resistance});
    }
    function onClick(event) {
        const world = board.pick(event);
        if (!world) return;
        try {
            if (state.mode === 'adapter') {
                if (findPad(world)) setMessage('이미 패드가 있는 위치입니다.');
                else createPad(world);
            } else if (state.mode === 'pipe') {
                const clickCount = event.origin?.detail ?? event.originalEvent?.detail ?? 1;
                if (clickCount < 2) drawPipe(world, findPad(world));
            }
        } catch (error) { setMessage(error.message || String(error)); console.error(error); }
    }
    function onMove(event) {
        const world = board.pick(event);
        const adapter = world ? findPad(world) : null;
        setHovered(adapter);
        if (draft && world) {
            const point = adapter?.userData.boardPoint ?? world;
            draft.previewPipe(point.x, point.y, point.z);
        } else if (draft) draft.endPreviewPipe();
    }
    function getFocusView(camera, control, destination) {
        const direction = camera.getWorldDirection(destination.clone());
        const minDistance = Math.max(Number.EPSILON, camera.near * 2, control.getFactor().minDistance ?? 0);
        let distance;
        let zoom = camera.zoom;

        if (camera.isOrthographicCamera) {
            const heightDifference = destination.z - camera.position.z;
            const planeDepth = Math.abs(direction.z) >= 0.01 && direction.z * heightDifference > 0
                ? heightDifference / direction.z : camera.position.distanceTo(control.target);
            const currentDistance = Math.max(minDistance, planeDepth);
            // 직교 카메라의 확대 배율과 컨트롤러의 초점 거리를 같은 비율로 조정합니다.
            distance = Math.max(minDistance, currentDistance * (FOCUS_VIEW_HEIGHT / camera.getViewHeight()));
            zoom *= currentDistance / distance;
        } else {
            const viewHeightAtUnitDistance = camera.getViewSize(1, new GeOnDT.THREE.Vector2()).y;
            distance = Math.max(minDistance, FOCUS_VIEW_HEIGHT / viewHeightAtUnitDistance);
        }

        const position = destination.clone().addScaledVector(direction, -distance);
        return {position, zoom};
    }

    function moveCameraToGeometry(destination) {
        cancelFocus?.();
        app.stopFly();
        const camera = app.getCamera();
        const control = app.getMapControl();
        control.stopFly();
        const startPosition = camera.position.clone();
        const startTarget = control.target.clone();
        const startZoom = camera.zoom;
        const endView = getFocusView(camera, control, destination);
        const position = startPosition.clone();
        const target = startTarget.clone();
        let zoom = startZoom;
        let frame;
        let startTime;

        return new Promise(resolve => {
            function finish() {
                if (cancelFocus !== finish) return;
                cancelFocus = null;
                cancelAnimationFrame(frame);
                control.removeEventListener('start', finish);
                resolve();
            }
            function update(time) {
                if (app.isDisposed() || app.getCamera() !== camera || app.getMapControl() !== control
                    || !camera.position.equals(position) || !control.target.equals(target) || camera.zoom !== zoom) {
                    finish();
                    return;
                }
                startTime ??= time;
                const progress = Math.min((time - startTime) / FOCUS_DURATION_MS, 1);
                const eased = progress * progress * (3 - 2 * progress);
                position.lerpVectors(startPosition, endView.position, eased);
                target.lerpVectors(startTarget, destination, eased);
                camera.position.copy(position);
                control.target.copy(target);
                if (startZoom !== endView.zoom) {
                    // 직교 투영은 화면 범위가 zoom의 역수에 비례해 이동 거리와 같은 비율로 보간합니다.
                    zoom = 1 / GeOnDT.THREE.MathUtils.lerp(1 / startZoom, 1 / endView.zoom, eased);
                    camera.zoom = zoom;
                    camera.updateProjectionMatrix();
                }
                app.drawWork(20);
                if (progress < 1) frame = requestAnimationFrame(update);
                else finish();
            }

            cancelFocus = finish;
            control.addEventListener('start', finish);
            frame = requestAnimationFrame(update);
        });
    }

    function getPipeMidpoint(pipe) {
        const path = pipe.getGeometry()?.parameters?.path;
        if (path) return pipe.localToWorld(path.getPointAt(0.5));

        const waypoints = pipe.userData.waypoints;
        const distance = waypoints?.at(-1)?.distance / 2;
        if (!(distance > 0)) return undefined;
        const index = waypoints.findIndex(point => point.distance >= distance);
        if (index < 1) return undefined;
        const start = waypoints[index - 1];
        const end = waypoints[index];
        return start.point.clone().lerp(end.point, (distance - start.distance) / (end.distance - start.distance));
    }

    /**
     * 선택을 유지하며 연결 패드의 중심이나 전선 경로의 중간점을 같은 화면 배율로 보여줍니다.
     *
     * @param {string} uuid 카메라가 바라볼 객체의 식별자
     * @returns {Promise<void> | undefined} 시작한 이동이 끝나거나 중단되면 완료되는 Promise
     */
    function focusGeometry(uuid) {
        const geometry = findSelectableGeometry(uuid);
        if (!geometry || geometry._disposed) return;
        const padPoint = geometry.userData.boardPoint;
        if (padPoint) return moveCameraToGeometry(padPoint);
        if (!geometry.isFlowPipe) return;
        const midpoint = getPipeMidpoint(geometry);
        if (midpoint) return moveCameraToGeometry(midpoint);
    }

    /**
     * 기판의 객체를 선택합니다.
     *
     * @param {string | undefined} uuid 선택할 객체의 식별자. 값이 없으면 선택을 해제합니다.
     */
    function selectGeometry(uuid) {
        const geometry = findSelectableGeometry(uuid);
        selector.clearSelect();
        state.selected = geometry;
        if (state.selected) selector.addSelected(state.selected);
        notify(true);
    }
    function onSelection(event) { selectGeometry(event.data?.[0]?.uuid); }
    function setMode(mode) {
        if (!['adapter', 'pipe', 'select'].includes(mode)) throw new RangeError('지원하지 않는 편집 모드입니다.');
        cancelDraft();
        app.off('click', onClick);
        app.off('dblclick', finishPipe);
        app.off('mousemove', onMove);
        state.mode = mode;
        if (mode === 'select') selector.active();
        else {
            selector.deactive();
            app.on('click', onClick);
            if (mode === 'pipe') {
                app.on('dblclick', finishPipe);
                app.on('mousemove', onMove);
            }
        }
        setMessage(mode === 'adapter' ? '기판을 클릭해 금색 패드를 추가하십시오.'
            : mode === 'pipe' ? '기판이나 패드를 클릭해 배선하고 더블클릭으로 확정하십시오.' : '패드나 전선을 클릭해 선택하십시오. 연결 정보는 왼쪽 창에서 확인할 수 있습니다.');
    }
    function getSelectedNode() {
        const node = state.selected?.userData.node;
        return node && nodeManager.getNode(node.id) === node ? node : null;
    }
    function describe(geom) { return geom ? {uuid: geom.uuid, name: geom.name} : null; }
    function getGeometryProperties(geometry) {
        const raw = geometry.getProperties?.() || {};
        return raw instanceof Map ? Object.fromEntries(raw) : {...raw};
    }
    function readSelection() {
        const object = state.selected;
        if (!object || object._disposed) return null;
        const data = object.userData;
        const properties = getGeometryProperties(object);
        if (!data.linkId) {
            const inputs = [];
            const via = [];
            const outputs = [];
            for (const pipe of getPipes()) {
                const {startAdapter, endAdapter, waypoints} = pipe.userData;
                const connection = describe(pipe);
                if (endAdapter === object) inputs.push(connection);
                if (waypoints.slice(1, -1).some(point => point.adapter === object)) via.push(connection);
                if (startAdapter === object) outputs.push(connection);
            }
            return {...describe(object), properties, linkId: null, nodeId: getSelectedNode()?.id ?? null,
                inputs, via, outputs};
        }
        const via = data.waypoints?.slice(1, -1).map(point => point.adapter).filter(Boolean) ?? [];
        return {...describe(object), properties, linkId: data.linkId,
            start: describe(data.startAdapter), end: describe(data.endAdapter),
            via: [...new Set(via)].map(describe)};
    }

    function getSelectedPipe(uuid) {
        const pipe = state.selected;
        return pipe?.isFlowPipe && pipe.userData.linkId && pipe.uuid === uuid && !pipe._disposed ? pipe : null;
    }

    function readPipeSettings(pipe) {
        const {flowType, flowSpeed, piperadius, flowStyle, style} = pipe.getParam();
        return {flowType, flowSpeed, piperadius, color: style.color, opacity: style.opcity,
            flowStyle: {...flowStyle, ...flowAppearance.get(pipe)}};
    }

    function readPipeOptions(uuid) {
        const pipe = getSelectedPipe(uuid);
        return pipe ? readPipeSettings(pipe) : null;
    }

    function applyPipeOptions(uuid, next) {
        const pipe = getSelectedPipe(uuid);
        if (!pipe) throw new Error('수정할 파이프를 다시 선택하십시오.');

        const {flowType, flowSpeed, flowStyle, color, opacity, piperadius} = next;
        const appearance = {color: flowStyle.color, opacity: flowStyle.opacity};
        const currentAppearance = visibleFlows.has(pipe) ? appearance : {color, opacity};
        pipe.setBaseColor(color, opacity);
        pipe.setFlowOptions({flowType, flowSpeed, flowStyle: {...flowStyle, ...currentAppearance}});
        flowAppearance.set(pipe, appearance);
        if (piperadius !== pipe.getPipeRadius()) {
            pipe.setParam({piperadius});
            calculateCurrent(pipe);
        }
        app.drawWork(20);
        notify();
    }

    /** @returns {object} 완성된 전선과 패드를 담은 JSON 저장용 데이터 */
    function exportWiring() {
        const origin = board.point(0, 0);
        const toBoardPosition = point => [point.x - origin.x, point.y - origin.y];
        const toHex = color => `#${new GeOnDT.THREE.Color(color).getHexString()}`;
        const pads = getGeometries().filter(geometry => geometry.userData.boardPoint);
        const padIndexes = new Map(pads.map((pad, index) => [pad, index]));
        return {
            version: WIRING_FILE_VERSION,
            pads: pads.map(pad => ({
                name: pad.name,
                position: toBoardPosition(pad.userData.boardPoint),
                properties: getGeometryProperties(pad)
            })),
            pipes: getPipes().map(pipe => {
                const settings = readPipeSettings(pipe);
                return {
                    name: pipe.name,
                    points: pipe.userData.waypoints.map(({point, adapter}) => ({
                        position: toBoardPosition(point), pad: padIndexes.get(adapter) ?? null
                    })),
                    settings: {...settings, color: toHex(settings.color),
                        flowStyle: {...settings.flowStyle, color: toHex(settings.flowStyle.color)}}
                };
            })
        };
    }

    function decodeWiring(file) {
        if (file?.version !== WIRING_FILE_VERSION || !Array.isArray(file.pads) || !Array.isArray(file.pipes)) {
            throw new TypeError('지원하는 PCB 배선 JSON 파일을 선택하십시오.');
        }
        function readPoint(position) {
            if (!Array.isArray(position) || position.length !== 2 || !position.every(Number.isFinite)) {
                throw new TypeError('배선 좌표 형식이 올바르지 않습니다.');
            }
            const point = board.point(position[0], position[1]);
            if (!board.contains(point)) throw new RangeError('기판 범위 밖에 있는 배선 좌표입니다.');
            return point;
        }
        const pads = file.pads.map(pad => {
            if (typeof pad?.name !== 'string' || !pad.properties || typeof pad.properties !== 'object'
                || Array.isArray(pad.properties)) throw new TypeError('패드 정보 형식이 올바르지 않습니다.');
            return {name: pad.name, point: readPoint(pad.position), properties: pad.properties};
        });
        const pipes = file.pipes.map(pipe => {
            if (typeof pipe?.name !== 'string' || !Array.isArray(pipe.points) || pipe.points.length < 2) {
                throw new TypeError('전선에는 이름과 경로점이 두 개 이상 필요합니다.');
            }
            const settings = pipe.settings;
            if (typeof settings?.flowType !== 'string' || !Number.isFinite(settings.flowSpeed) || settings.flowSpeed <= 0
                || !Number.isFinite(settings.piperadius) || settings.piperadius <= 0
                || !isFileColor(settings.color) || !isOpacity(settings.opacity)
                || !isFileColor(settings.flowStyle?.color) || !isOpacity(settings.flowStyle.opacity)) {
                throw new TypeError(`전선 설정 형식이 올바르지 않습니다. ${pipe.name}`);
            }
            const points = pipe.points.map(entry => {
                if (!entry || (entry.pad !== null
                    && (!Number.isInteger(entry.pad) || entry.pad < 0 || entry.pad >= pads.length))) {
                    throw new RangeError(`존재하지 않는 패드에 연결된 전선입니다. ${pipe.name}`);
                }
                const point = readPoint(entry.position);
                return {point: entry.pad === null ? point : pads[entry.pad].point, pad: entry.pad};
            });
            return {name: pipe.name, points, settings};
        });
        return {pads, pipes};
    }

    function isFileColor(color) { return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color); }
    function isOpacity(value) { return Number.isFinite(value) && value >= 0 && value <= 1; }

    function latestNameIndex(entries, prefix, index) {
        for (const {name} of entries) {
            if (!name.startsWith(prefix)) continue;
            const suffix = name.slice(prefix.length);
            const number = Number(suffix);
            if (Number.isSafeInteger(number) && number < Number.MAX_SAFE_INTEGER && String(number) === suffix) {
                index = Math.max(index, number);
            }
        }
        return index;
    }

    /**
     * 저장된 배선을 검증하고 새 배선 구성이 성공하면 현재 배선을 교체합니다.
     *
     * @param {object} file JSON에서 읽은 배선 데이터
     */
    function importWiring(file) {
        const {pads, pipes} = decodeWiring(file);
        const previous = new Set(getGeometries());
        restoringWiring = true;
        try {
            try {
                const adapters = pads.map(({name, point, properties}) => {
                    const adapter = createPad(point, name);
                    adapter.setProperties(properties);
                    return adapter;
                });
                for (const {name, points, settings} of pipes) {
                    const pipe = createPipe(name);
                    const {color, opacity, flowType, flowSpeed, flowStyle, piperadius} = settings;
                    pipe.setBaseColor(color, opacity);
                    pipe.setParam({piperadius});
                    pipe.setFlowOptions({flowType, flowSpeed, flowStyle});
                    flowAppearance.set(pipe, {color: flowStyle.color, opacity: flowStyle.opacity});
                    showPipeBody(pipe);
                    for (const {point, pad} of points) {
                        if (!appendPipePoint(pipe, point, pad === null ? null : adapters[pad])) {
                            throw new RangeError(`같은 위치가 연속으로 지정된 전선입니다. ${name}`);
                        }
                    }
                    if (!(pipe.getLength() > 0)) throw new RangeError(`길이가 없는 전선입니다. ${name}`);
                    registerPipe(pipe);
                }
            } catch (error) {
                // 새 배선만 제거하여 기존 선택과 재생 상태를 보존합니다.
                for (const geometry of getGeometries().reverse()) {
                    if (!previous.has(geometry)) removeGeometry(geometry);
                }
                throw error;
            }

            cancelFocus?.();
            player.stop();
            cancelDraft();
            selector.clearSelect();
            state.selected = null;
            for (const geometry of previous) removeGeometry(geometry);
            padCount = latestNameIndex(pads, 'pad_', padCount);
            pipeCount = latestNameIndex(pipes, 'flow_', pipeCount);
        } finally {
            restoringWiring = false;
        }
        app.drawWork(20);
        setMessage(`패드 ${pads.length}개와 전선 ${pipes.length}개를 불러왔습니다.`);
    }

    function clear() {
        player.stop();
        cancelDraft();
        selector.clearSelect();
        state.selected = null;
        vectorLayer.clear();
        setMessage('패드와 전선을 지웠습니다. 기판에 다시 그리거나 분기 샘플을 불러올 수 있습니다.');
    }

    /**
     * 선두가 경유·끝 어댑터에 도착하면 해당 노드의 출발 파이프를 시작합니다.
     * LED 입력부에 도착한 흐름이 남아 있는 동안 해당 LED를 켭니다.
     * 각 회차에서 파이프를 한 번씩 재생하고, 모든 분기가 끝나면 같은 시작점에서 다시 재생합니다.
     * 정지하면 반복 예약, 이벤트와 흐름 표시를 정리합니다.
     *
     * @param {object} nodeManager 입력·출력 연결 조회 관리자
     * @returns {object} 재생 제어기
     */
    function createGraphPlayer(nodeManager) {
        let state = 'stopped';
        let currentRun = null;

        function enqueueLink(run, edge) {
            const pipe = edge?.userData?.object;
            if (!edge || run.scheduled.has(edge.id) || !run.available.has(pipe)
                || pipe._disposed || nodeManager.getLink(edge.id) !== edge || pipe.userData.linkId !== edge.id) return;
            run.scheduled.add(edge.id);
            run.queue.push(edge);
        }

        function enqueueNode(run, node) {
            if (!node || nodeManager.getNode(node.id) !== node) return;
            for (const edge of nodeManager.getOutLinks(node)) enqueueLink(run, edge);
        }

        function getArrivalStops(pipe) {
            const waypoints = pipe.userData.waypoints;
            const totalDistance = waypoints.at(-1).distance;
            const stops = [];
            // 예제는 장력 0의 경로를 사용하므로 클릭 순서대로 누적한 거리로 도착 시점을 찾습니다.
            for (const waypoint of waypoints.slice(1)) {
                const node = waypoint.adapter?.userData.node;
                const led = board.findLedInput(waypoint.point, Boolean(waypoint.adapter));
                if (node || led >= 0) stops.push({node, led, progress: waypoint.distance / totalDistance});
            }
            return stops;
        }

        function findStartingPipes(available) {
            const downstream = new Map();
            for (const pipe of available) {
                const nextPipes = new Set();
                for (const {node} of getArrivalStops(pipe)) {
                    if (!node || nodeManager.getNode(node.id) !== node) continue;
                    for (const edge of nodeManager.getOutLinks(node)) {
                        const next = edge.userData?.object;
                        if (available.has(next) && nodeManager.getLink(next.userData.linkId) === edge) nextPipes.add(next);
                    }
                }
                downstream.set(pipe, nextPipes);
            }

            const visited = new Set();
            function visitPipes(first, onFinish) {
                const pending = [{pipe: first, leaving: false}];
                while (pending.length) {
                    const {pipe, leaving} = pending.pop();
                    if (leaving) {
                        onFinish(pipe);
                        continue;
                    }
                    if (visited.has(pipe)) continue;
                    visited.add(pipe);
                    if (onFinish) pending.push({pipe, leaving: true});
                    for (const next of downstream.get(pipe)) pending.push({pipe: next, leaving: false});
                }
            }

            const finished = [];
            for (const pipe of available) visitPipes(pipe, item => finished.push(item));

            // 탐색 완료 순서를 뒤집으면 상류 연결부터 만나므로 후속 경로와 순환의 중복 시작을 피합니다.
            const startingPipes = [];
            visited.clear();
            for (const pipe of finished.reverse()) {
                if (visited.has(pipe)) continue;
                startingPipes.push(pipe);
                visitPipes(pipe);
            }
            return startingPipes;
        }

        function fail(error) {
            stop();
            console.error('흐름 재생 실패', error);
            setStatus('재생 오류');
            setMessage(error.message || '흐름을 재생하지 못했습니다.');
        }

        function getTailProgress(head, length, flowType, flowStyle) {
            // 채우기와 자동 개수 모드는 끝날 때까지 흐름의 뒤쪽 경계가 출발점에 머뭅니다.
            if (flowType === 'COLOR_FILL' || flowStyle.autoNum) return 0;
            const band = flowStyle.bandLength / length;
            const gap = Math.min(flowStyle.bandGap / length, 0.95);
            return head - (band + (flowStyle.bandNum - 1) * (band + gap));
        }

        function setPipeLed(run, pipe, led, active) {
            const sources = run.ledSources[led];
            if (active) sources.add(pipe);
            else sources.delete(pipe);
            if (currentRun === run) board.setLed(led, sources.size > 0);
        }

        function startPipe(run, edge) {
            const pipe = edge.userData.object;
            const speed = Number(pipe.getParam().flowSpeed);
            if (!Number.isFinite(speed) || speed <= 0 || !(pipe.getLength() > 0)) {
                throw new RangeError('파이프의 속도와 길이는 0보다 커야 합니다.');
            }
            const stops = getArrivalStops(pipe);
            const ledStops = new Map();
            for (const {led, progress} of stops) {
                if (led < 0) continue;
                if (!ledStops.has(led)) ledStops.set(led, []);
                ledStops.get(led).push(progress);
            }
            let nextStop = 0;
            const updateKey = `graph_${run.id}_${edge.id}_update`;
            const endKey = `graph_${run.id}_${edge.id}_end`;
            const disposeKey = `graph_${run.id}_${edge.id}_dispose`;
            function cleanup() {
                pipe.off('flowUpdate', updateKey);
                pipe.off('flowEnd', endKey);
                pipe.off('dispose', disposeKey);
                run.active.delete(pipe);
                for (const led of ledStops.keys()) setPipeLed(run, pipe, led, false);
            }
            function enqueueReachedStops(progress) {
                while (nextStop < stops.length && stops[nextStop].progress <= progress) {
                    enqueueNode(run, stops[nextStop++].node);
                }
            }
            function onUpdate(event) {
                if (currentRun !== run) return;
                try {
                    if (!visibleFlows.has(pipe)) {
                        // 재생 시간이 반영된 첫 프레임에 사용자가 설정한 흐름 색과 불투명도를 적용합니다.
                        pipe.setFlowOptions({flowStyle: flowAppearance.get(pipe)});
                        visibleFlows.add(pipe);
                    }
                    if (nextStop >= stops.length && ledStops.size === 0) {
                        pipe.off('flowUpdate', updateKey);
                        return;
                    }
                    // flowUpdate의 진행률에는 뒷부분의 종료 지연이 포함되므로 선두 위치를 따로 구합니다.
                    const {flowSpeed, flowType, flowStyle} = pipe.getParam();
                    const length = pipe.getLength();
                    const head = event.data.timeSec * flowSpeed / length;
                    if (ledStops.size) {
                        const tail = getTailProgress(head, length, flowType, flowStyle);
                        for (const [led, points] of ledStops) {
                            setPipeLed(run, pipe, led, points.some(point => tail <= point && point <= head));
                        }
                    }
                    if (nextStop < stops.length && head >= stops[nextStop].progress) {
                        enqueueReachedStops(head);
                        drain(run);
                    }
                } catch (error) { fail(error); }
            }
            function onEnd() {
                if (currentRun !== run) return;
                try {
                    enqueueReachedStops(1);
                    showPipeBody(pipe);
                    cleanup();
                    app.drawWork(20);
                    drain(run);
                } catch (error) { fail(error); }
            }
            pipe.flowStop(true);
            run.pipes.add(pipe);
            run.active.set(pipe, cleanup);
            // 재생 시작 전에 구독하여 시작 직후 발생하는 이벤트도 같은 실행에서 처리한다.
            pipe.on('flowUpdate', onUpdate, updateKey);
            pipe.on('flowEnd', onEnd, endKey);
            pipe.on('dispose', () => {
                if (currentRun === run) stop();
            }, disposeKey);
            pipe.flowStart();
            app.drawWork(20);
        }

        function turnOffLeds() {
            board.setLed(0, false);
            board.setLed(1, false);
        }

        function cancelRepeat(run) {
            clearTimeout(run.repeatTimer);
            run.repeatTimer = null;
        }

        function scheduleRepeat(run) {
            if (run.repeatTimer !== null) return;
            // 흐름이 모두 지나간 상태를 보여 준 뒤 다음 회차를 시작합니다.
            run.repeatTimer = setTimeout(() => {
                run.repeatTimer = null;
                if (currentRun !== run || state !== 'running') return;

                try {
                    turnOffLeds();
                    run.scheduled.clear();
                    run.queue.length = 0;
                    run.queueIndex = 0;
                    for (const edge of run.startingLinks) enqueueLink(run, edge);
                    drain(run);
                } catch (error) { fail(error); }
            }, REPEAT_DELAY_MS);
        }

        function drain(run) {
            if (currentRun !== run || run.draining || state !== 'running') return;
            run.draining = true;
            try {
                while (currentRun === run && state === 'running' && run.queueIndex < run.queue.length) {
                    startPipe(run, run.queue[run.queueIndex++]);
                }
            } catch (error) { fail(error); }
            finally { run.draining = false; }
            if (currentRun === run && state === 'running' && run.active.size === 0
                && run.queueIndex === run.queue.length) {
                if (run.scheduled.size) {
                    scheduleRepeat(run);
                } else {
                    currentRun = null;
                    state = 'stopped';
                    setStatus('연결된 파이프 없음');
                }
            }
        }

        function stop() {
            const run = currentRun;
            currentRun = null;
            state = 'stopped';
            turnOffLeds();
            if (run) {
                cancelRepeat(run);
                for (const cleanup of [...run.active.values()]) cleanup();
                run.queue.length = 0;
            }
            const pipes = new Set([...getPipes(), ...(run?.pipes || [])]);
            for (const pipe of pipes) {
                if (pipe._disposed) continue;
                pipe.flowStop(true);
                showPipeBody(pipe);
            }
            setStatus('정지');
        }

        return {
            start(node, pipe) {
                stop();
                const available = new Set(getPipes().filter(candidate => !candidate._disposed
                    && nodeManager.getLink(candidate.userData.linkId)?.userData?.object === candidate));
                const startingPipes = pipe || node ? [] : findStartingPipes(available);
                const run = {
                    id: crypto.randomUUID(), available,
                    scheduled: new Set(), active: new Map(), pipes: new Set(), ledSources: [new Set(), new Set()],
                    queue: [], queueIndex: 0, draining: false, startingLinks: [], repeatTimer: null
                };
                currentRun = run;
                state = 'running';
                setStatus(pipe ? '선택 파이프부터 반복 재생' : node ? '선택 노드부터 반복 재생' : '연결망 반복 재생');
                if (pipe) enqueueLink(run, nodeManager.getLink(pipe.userData.linkId));
                else if (node) enqueueNode(run, node);
                else {
                    for (const start of startingPipes) enqueueLink(run, nodeManager.getLink(start.userData.linkId));
                }
                run.startingLinks = run.queue.slice();
                drain(run);
            },
            pause() {
                if (!currentRun || state !== 'running') return;
                state = 'paused';
                cancelRepeat(currentRun);
                for (const pipe of currentRun.active.keys()) pipe.flowPause();
                setStatus('일시정지');
            },
            resume() {
                if (!currentRun || state !== 'paused') return;
                state = 'running';
                for (const pipe of currentRun.active.keys()) pipe.flowResume();
                setStatus('반복 재생 중');
                drain(currentRun);
            },
            stop,
            get state() { return state; }
        };
    }


    const player = createGraphPlayer(nodeManager);
    selector.on('end', onSelection);
    setMode('select');
    loadSample();

    function cleanup() {
        if (disposed) return;
        disposed = true;
        cancelFocus?.();
        player.stop();
        app.off('click', onClick);
        app.off('dblclick', finishPipe);
        app.off('mousemove', onMove);
        selector.off('end', onSelection);
        clear();
        selector.deactive();
        app.removeSelect(selector);
        app.removeLayer(vectorLayer);
        subscribers.clear();
    }
    return {
        setMode, cancelDraft, clear, selectGeometry, focusGeometry, loadSample,
        readPipeOptions, applyPipeOptions, exportWiring, importWiring,
        deleteSelected() { const selected = state.selected; player.stop(); selector.clearSelect(); state.selected = null; removeGeometry(selected); notify(); },
        closeSelection() { selector.clearSelect(); state.selected = null; notify(); },
        start() {
            const pipe = getSelectedPipe(state.selected?.uuid);
            const node = getSelectedNode();
            cancelDraft();
            player.start(node, pipe);
        },
        pause() { player.pause(); }, resume() { player.resume(); }, stop() { player.stop(); }, cleanup,
        readState() { return {...state, selected: readSelection(), drawing: Boolean(draft), hasWiring: getGeometries().length > 0}; },
        subscribe(listener) { subscribers.add(listener); return () => subscribers.delete(listener); }
    };
}

/**
 * 예제의 지도 이벤트·선택기·도형과 그래프 참조를 정리합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {{cleanup: function(): void}} example 예제 동작
 */
export function dispose(context, example) { example.cleanup(); }
