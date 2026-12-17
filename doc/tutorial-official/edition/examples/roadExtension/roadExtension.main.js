// @example-code:start road.cycle
/** 마주 보는 직진과 보호 좌회전을 분리한 예시 시간입니다. 단위는 초입니다. */
const SECONDS = {green: 10, left: 4, yellow: 2, red: 1};

/**
 * 각 도로에 직진을 한 번씩 배정한 뒤 보호 좌회전을 순서대로 배정합니다.
 * 각 단계 사이에 황색과 전 방향 정지를 두고, 실제 출구가 있는 방향만 허용합니다.
 *
 * @param {Array<object>} arms 교차로로 진입하는 실제 방향
 * @returns {Array<object>} 각 단계의 허용 방향과 점등 상태
 */
function makeCycle(arms) {
    const steps = [];
    const addMovement = (active, phase) => {
        if (!active.length) return;
        steps.push({active, phase}, {active, phase: 'yellow'}, {active: [], phase: 'red'});
    };
    const groups = Array.from(new Set(arms.map(arm => arm.path)), path => arms.filter(arm => arm.path === path));
    const leftTurns = [];
    for (const incoming of groups) {
        if (!incoming.length) continue;
        // 도로를 교차로에서 끊어 그린 경우, 짝이 없는 진입로 중 정반대에서 15도 이내인 가장 가까운 방향을 찾습니다.
        if (incoming.length === 1) {
            let opposite;
            let best = -Math.cos(15 * Math.PI / 180);
            for (const other of groups) {
                if (other === incoming || other.length !== 1) continue;
                const dot = incoming[0].forward.dot(other[0].forward);
                if (dot <= best) {
                    opposite = other;
                    best = dot;
                }
            }
            if (opposite) incoming.push(opposite.pop());
        }
        if (incoming.length === 2) addMovement(incoming, 'green');
        // 출구는 상대 진입 방향의 반대입니다. T자에서 실제 좌측 출구가 있는 쪽만 화살표를 켭니다.
        const left = incoming.filter(arm => arms.some(other => !incoming.includes(other) &&
            arm.forward.y * other.forward.x - arm.forward.x * other.forward.y > 0.01));
        leftTurns.push(left);
    }
    for (const left of leftTurns) addMovement(left, 'left');
    return steps;
}

/**
 * 교차로를 함께 불러올 때 각 주기 안에서 시작 시점을 분산합니다.
 *
 * @param {object} site 새로 배치할 교차로
 * @param {number} fraction 첫 교차로부터 순서대로 배정한 주기 내 위치(0 이상 1 미만)
 */
function startCycle(site, fraction) {
    const duration = site.steps.reduce((total, step) => total + SECONDS[step.phase], 0);
    let elapsed = Math.floor(duration * fraction);
    site.step = 0;
    while (elapsed >= SECONDS[site.steps[site.step].phase]) {
        elapsed -= SECONDS[site.steps[site.step].phase];
        site.step++;
    }
    applyStep(site, elapsed);
}

/**
 * 현재 단계에서 진입이 허용되지 않은 모든 신호등은 정지 상태로 둡니다.
 *
 * @param {object} junction 자동 제어 중인 교차로
 * @param {number} [elapsed=0] 처음 배치할 때 현재 단계에서 이미 지난 시간(초)
 */
function applyStep(junction, elapsed = 0) {
    const {active, phase} = junction.steps[junction.step];
    junction.seconds = SECONDS[phase] - elapsed;
    junction.until = performance.now() + junction.seconds * 1000;
    for (const arm of junction.approaches) arm.setSignal(active.includes(arm) ? phase : 'red');
}

/**
 * 다른 진입로의 신호만 바뀌는 단계는 대기 시간에 합산합니다.
 *
 * @param {object} site 자동 제어 중인 교차로
 * @param {object} arm 표시할 진입 방향
 * @returns {number | undefined} 다음 신호 변경까지 남은 초, 한 주기 동안 바뀌지 않으면 undefined
 */
function secondsUntilChange(site, arm) {
    let seconds = site.seconds;
    for (let offset = 1; offset < site.steps.length; offset++) {
        const step = site.steps[(site.step + offset) % site.steps.length];
        const value = step.active.includes(arm) ? step.phase : 'red';
        if (value !== arm.value) return seconds;
        seconds += SECONDS[step.phase];
    }
}
// @example-code:end road.cycle

// @example-code:start road.signal
/**
 * 고정 부품은 한꺼번에 배치하고, 모프 타깃이 있는 등은 진입 방향별로 제어합니다.
 *
 * @param {import('three').Group} model 지주 바닥이 원점인 신호등
 * @returns {object} 배치 그룹과 신호 변경·해제 함수
 */
function createSignalModel(model) {
    const THREE = GeOnDT.THREE;
    const group = new THREE.Group();
    const head = model.getObjectByName('SignalHead');
    const boom = model.getObjectByName('Boom');
    const reach = head ? -head.position.x : 0;
    const fixedParts = [];
    const lampParts = [];
    const phases = ['red', 'yellow', 'left', 'green', 'both'];
    model.traverse(node => {
        if (!node.isMesh) return;
        if (!node.morphTargetInfluences?.length) {
            fixedParts.push({node, batch: null});
            return;
        }
        const targets = phases.filter(name => Number.isInteger(node.morphTargetDictionary?.[name]));
        lampParts.push({node, targets});
    });

    /**
     * 현재 진입 방향에서 사용할 등만 배치하고 신호 이름으로 점등할 함수를 반환합니다.
     *
     * @returns {function(string): void} 모델의 신호 이름 또는 off를 받는 함수
     */
    function placeLamps() {
        const controls = [];
        for (const {node, targets} of lampParts) {
            // 공통 모프 인스턴싱 셰이더의 instanceIndex는 간접 인스턴싱에서만 선언됩니다.
            // 일반 메시로 기하와 재질을 공유하고, 가중치만 복사해 방향별 신호를 분리합니다.
            const lamp = new THREE.Mesh(node.geometry, node.material);
            lamp.matrixAutoUpdate = false;
            lamp.matrix.copy(node.matrixWorld);
            lamp.matrixWorldNeedsUpdate = true;
            lamp.morphTargetInfluences = node.morphTargetInfluences.slice();
            group.add(lamp);
            for (const name of targets) {
                controls.push({weights: lamp.morphTargetInfluences, index: node.morphTargetDictionary[name], name});
            }
        }
        return value => {
            for (const {weights, index, name} of controls) weights[index] = name === value ? 1 : 0;
        };
    }

    /** 인스턴스 전용 버퍼만 해제합니다. 공유 기하와 재질은 원본을 제거할 때 정리합니다. */
    function clear() {
        group.clear();
        for (const part of fixedParts) {
            part.batch?.dispose();
            part.batch = null;
        }
    }

    /**
     * 지도상의 큰 월드 좌표는 그룹에 두고 인스턴스 행렬에는 상대 위치만 저장합니다.
     *
     * @param {Array<object>} arms 교차로별로 모은 진입 방향 목록
     */
    function place(arms) {
        clear();
        if (!arms.length) return;
        group.position.copy(arms[0].position);
        for (const part of fixedParts) {
            const {geometry, material} = part.node;
            part.batch = new THREE.InstancedMesh(geometry, material, arms.length);
            group.add(part.batch);
        }
        arms.forEach((arm, index) => {
            model.position.subVectors(arm.position, group.position);
            model.scale.setScalar(arm.scale);
            model.rotation.set(Math.PI / 2, 0, arm.bearing, 'ZXY');
            if (boom && reach > 0) {
                boom.scale.x = arm.reach / reach;
                head.position.x = -arm.reach;
            }
            model.updateMatrixWorld(true);
            for (const {node, batch} of fixedParts) batch.setMatrixAt(index, node.matrixWorld);
            const setLamps = placeLamps();
            arm.target = (head ?? model).getWorldPosition(new THREE.Vector3()).add(group.position);
            arm.setSignal = value => {
                if (arm.value === value) return;
                arm.value = value;
                setLamps(value);
            };
        });
    }

    return {group, place, clear};
}
// @example-code:end road.signal

/**
 * 예제에서만 신호 교차로를 관리합니다. 자동 주기에는 하나의 타이머를 공유합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {import('@union3d/analy/UAnalyRoad').UAnalyRoad} analysis 도로 분석 객체
 * @param {function(string): string} getRoadLabel 도로명 표시 함수
 * @returns {object} 신호등 패널과 도로 편집에서 사용하는 상태와 동작
 */
function createTrafficSignals(context, analysis, getRoadLabel) {
    const {app} = context;
    const listeners = new Set();
    let model, display, timer;
    let disposed = false;
    const state = {junctions: [], selected: 0, approach: 0, error: ''};
    const current = () => state.junctions[state.selected];

    /** 주기 표시만 바뀔 때는 도로 정보와 편집 폼을 갱신하지 않습니다. */
    function notify() {
        for (const listener of listeners) listener();
    }

    /** 실제로 신호가 전환된 시점에 지도 갱신을 요청합니다. */
    function tick() {
        const now = performance.now();
        const remaining = current()?.seconds;
        let changed = false;
        for (const site of state.junctions) {
            if (!site.automatic) continue;
            site.seconds = Math.ceil((site.until - now) / 1000);
            if (site.seconds > 0) continue;
            // 탭 복귀 등으로 늦어져도 황색·전 방향 정지를 건너뛰지 않습니다.
            site.step = (site.step + 1) % site.steps.length;
            applyStep(site);
            changed = true;
        }
        if (changed) app.setUpdateDate();
        if (current()?.automatic && (changed || remaining !== current().seconds)) notify();
    }

    /** 마지막 자동 교차로가 사라지거나 수동으로 바뀌면 예약을 해제합니다. */
    function syncTimer() {
        if (state.junctions.some(site => site.automatic)) {
            if (timer === undefined) timer = setInterval(tick, 250);
        } else {
            clearInterval(timer);
            timer = undefined;
        }
    }

    /**
     * 도로망 편집이 끝난 뒤에만 위치를 다시 계산합니다. 남은 교차로는 개별 설정과 진행 단계를 유지합니다.
     *
     * @param {boolean} [replace=false] 전체 초기화·파일 교체로 기존 신호 상태를 버릴지 여부
     */
    function rebuild(replace = false) {
        if (!display || disposed) return;
        const previous = new Map();
        const selected = replace ? undefined : current()?.key;
        if (!replace) {
            for (const site of state.junctions) previous.set(site.key, site);
        }
        const junctions = findJunctions(analysis, getRoadLabel);
        display.place(junctions.flatMap(site => site.approaches));
        for (const [index, site] of junctions.entries()) {
            const old = previous.get(site.key);
            const resume = old?.steps.length === site.steps.length;
            site.automatic = old?.automatic ?? true;
            if (!site.automatic) {
                site.approaches.forEach((arm, i) => arm.setSignal(old.approaches[i].value));
            } else if (resume) {
                site.step = old.step;
                applyStep(site);
                site.until = old.until;
                site.seconds = old.seconds;
            } else {
                startCycle(site, index / junctions.length);
            }
        }
        state.junctions = junctions;
        state.selected = Math.max(0, junctions.findIndex(site => site.key === selected));
        if (!selected || current()?.key !== selected) state.approach = 0;
        syncTimer();
        app.setUpdateDate();
        notify();
    }

    /**
     * 선택한 신호등의 정면으로 이동합니다.
     *
     * @returns {Promise<void> | undefined} 카메라 이동 작업 또는 대상이 없으면 undefined
     */
    function focus() {
        const arm = current()?.approaches[state.approach];
        if (!arm || disposed || analysis.isDrawRoad()) return;
        const {x, y, z} = arm.target;
        return app.setCameraPosition(x, y, z, arm.bearing * 180 / Math.PI, 99, 5.5 * arm.scale, 350);
    }

    /**
     * 선택한 교차로를 수동으로 전환하고 지정한 진입 방향의 표시만 변경합니다.
     *
     * @param {'red' | 'yellow' | 'left' | 'green' | 'both' | 'off'} value 모델에 전달할 신호 이름
     */
    function setSignal(value) {
        const site = current();
        if (disposed || !site) return;
        if (site.automatic) {
            site.automatic = false;
            syncTimer();
        }
        site.approaches[state.approach].setSignal(value);
        app.setUpdateDate();
        notify();
    }

    /**
     * 수동으로 전환하면 현재 상태를 유지하고 자동으로 복귀하면 전 방향 정지부터 시작합니다.
     *
     * @param {boolean} automatic 선택한 교차로의 자동 순환 여부
     */
    function setAutomatic(automatic) {
        const site = current();
        if (disposed || !site || site.automatic === automatic) return;
        site.automatic = automatic;
        if (automatic) {
            site.step = site.steps.length - 1;
            applyStep(site);
            app.setUpdateDate();
        }
        syncTimer();
        notify();
    }

    /**
     * 신호등 한 대를 읽은 뒤 로딩이 끝난 시점의 도로망에 배치합니다.
     *
     * @returns {Promise<void>} 모델 배치 또는 오류 표시 작업
     */
    async function load() {
        let loader;
        try {
            loader = new GeOnDT.loader.UGLTFLoader();
            const url = `${GeOnDT_Proxy_Prefix}/data/component/signal-kr-4/signal-kr-4.glb`;
            const {scene} = await loader.loadAsync(url);
            if (disposed) {
                app.removeObject(scene);
                return;
            }
            model = scene;
            display = createSignalModel(model);
            app.addObject(display.group);
            rebuild();
        } catch (error) {
            if (disposed) return;
            state.error = '신호등을 표시하지 못했습니다. ' + String(error);
            notify();
        } finally {
            loader?.dispose();
        }
    }

    return {
        state, load, rebuild, current, focus, setSignal, setAutomatic, secondsUntilChange,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        dispose() {
            if (disposed) return;
            disposed = true;
            clearInterval(timer);
            listeners.clear();
            state.junctions = [];
            if (display) {
                display.clear();
                app.removeObject(display.group);
            }
            if (model) app.removeObject(model);
        }
    };
}

/**
 * 도로 중심선의 수평 길이를 기준으로 교점과 정지선 부근의 접선 방향을 구합니다.
 *
 * @param {import('@U3dRoadExtension').U3dRoadExtension} road 확정된 일반 도로
 * @returns {Array<object>} 누적 거리와 단위 방향을 포함하는 월드 좌표 선분 목록
 */
function centerSegments(road) {
    const segments = [];
    let distance = 0;
    for (let i = 1; i < road.center.length; i++) {
        const a = road.center[i - 1], b = road.center[i];
        const direction = b.clone().sub(a).setZ(0);
        const length = direction.length();
        if (length < 1e-6) continue;
        segments.push({a, b, direction: direction.divideScalar(length), start: distance, end: distance + length});
        distance += length;
    }
    return segments;
}

/**
 * 교차로와 정지선 사이에 곡선이 있으면 실제 지주 위치에서의 접선을 사용합니다.
 *
 * @param {object} entry 교점의 도로와 중심선 거리
 * @param {number} sign 원래 방향으로 진입하면 1, 반대 방향이면 -1
 * @returns {object | undefined} 신호등 배치 정보 또는 진입 구간이 없는 경우 undefined
 */
function approachAt({path, at, boundary, corner}, sign) {
    const {road, segments, label} = path;
    const length = segments.at(-1).end;
    const available = sign === 1 ? at : length - at;
    // T자 끝점이 상대 도로 안쪽까지 들어와도 반대편에 진입로를 만들지 않습니다.
    if (available <= boundary + 1) return;
    const distance = at - sign * Math.min(available - 0.5, boundary + corner);
    const segment = segments.find(part => part.end >= distance);
    if (!segment) return;
    const {a, b, start, end, direction} = segment;
    const center = a.clone().lerp(b, (distance - start) / (end - start));
    const forward = direction.clone().multiplyScalar(sign);
    const scale = 1 / GeOnDT.UMathEngine.getRealScaleAtGoogle(center.y);
    const right = forward.clone().set(forward.y, -forward.x, 0);
    const position = center.addScaledVector(right, road.width + scale);
    const bearing = Math.atan2(-forward.x, forward.y);
    const compass = ['남', '남동', '동', '북동', '북', '북서', '서', '남서'];
    const side = compass[(Math.round(bearing * 4 / Math.PI) + 8) % 8];
    return {path, sign, forward, position, bearing, scale, reach: 1 + road.width / (2 * scale),
        label: label + ' · ' + side + '쪽 진입'};
}

/**
 * 엔진에 등록된 교차 상대끼리만 비교합니다. 같은 두 도로가 여러 곳에서 만날 수도 있습니다.
 *
 * @param {Array<object>} crossings 실제 위치별로 모으는 교차로 목록
 * @param {object} first 첫째 도로의 중심선
 * @param {object} second 둘째 도로의 중심선
 */
function collectCrossings(crossings, first, second) {
    const w1 = first.road.width, w2 = second.road.width;
    const corner = Math.min(4.5, 0.85 * Math.min(w1, w2));
    for (const a of first.segments) {
        const u = a.direction;
        for (const b of second.segments) {
            const v = b.direction;
            const det = u.x * v.y - u.y * v.x;
            const sine = Math.abs(det);
            if (sine < 1e-5) continue;
            const x = b.a.x - a.a.x, y = b.a.y - a.a.y;
            const t = (x * v.y - y * v.x) / det;
            const s = (x * u.y - y * u.x) / det;
            // 도로 끝이 주도로의 중앙선에 조금 못 미친 T자만 폭 안에서 연장합니다.
            if (t < (a.start ? 0 : -w2 / sine) || s < (b.start ? 0 : -w1 / sine) ||
                t > a.end - a.start + (a === first.segments.at(-1) ? w2 / sine : 0) ||
                s > b.end - b.start + (b === second.segments.at(-1) ? w1 / sine : 0)) continue;
            const point = a.a.clone().lerp(a.b, t / (a.end - a.start));
            const height = b.a.z + (b.b.z - b.a.z) * s / (b.end - b.start);
            if (Math.abs(point.z - height) * GeOnDT.UMathEngine.getRealScaleAtGoogle(point.y) >= 0.15) continue;
            // 꼭짓점 양쪽 선분과 같은 지점에 합류한 여러 도로 쌍을 한 교차로로 묶습니다.
            let site = crossings.find(item => item.point.distanceTo(point) < Math.min(w1, w2));
            if (!site) {
                site = {point, entries: new Map()};
                crossings.push(site);
            }
            const skew = Math.abs(u.dot(v));
            for (const [path, at, boundary] of [
                [first, a.start + t, (w2 + skew * w1) / sine],
                [second, b.start + s, (w1 + skew * w2) / sine]
            ]) {
                const previous = site.entries.get(path);
                if (!previous || previous.boundary < boundary) site.entries.set(path, {path, at, boundary, corner});
            }
        }
    }
}

/**
 * 보이는 일반 도로의 신호 교차로만 찾아서 도로별 진입 방향과 이름을 정합니다.
 *
 * @param {import('@union3d/analy/UAnalyRoad').UAnalyRoad} analysis 도로 분석 객체
 * @param {function(string): string} getRoadLabel 예시의 도로명 표시 함수
 * @returns {Array<object>} 교차로별 진입 방향과 선택 목록
 */
function findJunctions(analysis, getRoadLabel) {
    const paths = new Map();
    for (const road of analysis.getRoads()) {
        const info = analysis.getRoadInfo(road);
        if (info?.kind !== 'road' || !info.visible || !info.intersections.length) continue;
        paths.set(road.name, {road, label: getRoadLabel(road.name), segments: centerSegments(road),
            intersections: info.intersections, order: paths.size});
    }
    const crossings = [];
    for (const path of paths.values()) {
        for (const name of path.intersections) {
            const other = paths.get(name);
            if (!other || other.order <= path.order || path.road.getIntersectionMode(other.road) !== 'signal') continue;
            collectCrossings(crossings, path, other);
        }
    }
    const junctions = [];
    const occurrences = new Map();
    for (const {entries} of crossings) {
        const approaches = [];
        for (const entry of entries.values()) {
            for (const sign of [1, -1]) {
                const arm = approachAt(entry, sign);
                if (arm) approaches.push(arm);
            }
        }
        if (approaches.length < 3) continue;
        const roads = [...entries.keys()];
        const names = roads.map(path => path.road.name);
        const pair = JSON.stringify(names);
        const occurrence = (occurrences.get(pair) ?? 0) + 1;
        occurrences.set(pair, occurrence);
        const label = roads.map(path => path.label).join(' × ') + (occurrence > 1 ? ' · ' + occurrence : '');
        const key = JSON.stringify([names, occurrence, approaches.map(arm => [arm.path.road.name, arm.sign])]);
        const steps = makeCycle(approaches);
        if (steps.length) junctions.push({key, label, approaches, steps});
    }
    return junctions;
}

/**
 * 도로 연결, 여의도역 일대와 T자 교차로 예시를 준비하고 도로 정보 조회와 JSON 저장·불러오기를 지원합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {Promise<object>} 도로 상태와 패널에서 사용할 동작
 */
export async function initialize(context) {
    const {app, config} = context;
    const {longitude, latitude} = config.home;
    const center = app.geographicToVector3({x: longitude, y: latitude, z: 0});
    const analysis = app.getAnalysis('Road').active();
    const initialIntersectionMode = analysis.getIntersectionMode();
    const initialLineWidthScale = analysis.getLineWidthScale();
    const defaultInputs = {width: 3.5, lanes: 2};
    const state = {
        ...defaultInputs, scene: null, drawing: false, inspecting: false, info: null,
        busy: false, message: '', error: false
    };
    // 예시의 생성 순서가 도로명을 결정하므로 삭제한 구간은 목록에서 null로 남깁니다.
    let sceneRoads = [];
    let sceneWidth = defaultInputs.width;
    const listeners = new Set();
    const downloads = new Map();
    let disposed = false;
    let clickKey = null;
    const traffic = createTrafficSignals(context, analysis, getRoadLabel);
    let drawFrame;

    /** 도로 입력과 패널 조작에서 생긴 변화를 구독자에게 알립니다. */
    function notify() {
        if (disposed) return;
        app.setUpdateDate();
        for (const listener of listeners) listener();
    }

    /**
     * 지도 입력 결과나 오류를 패널에 전달합니다.
     *
     * @param {string} message 안내 문구
     * @param {boolean} [error=false] 오류 표시 여부
     */
    function inform(message, error = false) {
        state.message = message;
        state.error = error;
        notify();
    }

    /**
     * 홈 지점에서의 수평 거리를 도로 생성에 필요한 위경도 좌표로 변환합니다.
     *
     * @param {number} line 편도 차로 수
     * @param {Array<Array<number>>} offsets 월드 좌표의 동서·남북 이동량
     * @returns {object} 도로 한 구간의 생성 옵션
     */
    function segment(line, offsets) {
        const positions = offsets.map(([x, y]) =>
            app.vector3ToGeoGraphic(center.clone().set(center.x + x, center.y + y, 0))
        );
        return {line, width: sceneWidth, positions};
    }

    const legacyLabels = ['의사당대로', '국제금융로', '여의동로', '여의나루로'];
    const streetNames = new Map([
        ['road0', '의사당대로'], ['road1', '국제금융로'], ['road3', '여의나루로'], ['road_3', '여의동로']
    ]);
    let yeouidoLabels = [];

    /**
     * 저장된 중심선과 자동 연결 원본까지 포함한 여의도역 도로망을 읽습니다.
     *
     * @returns {Promise<UAnalyRoadNetwork>} 예시 전용 도로망
     */
    // @example-code:start road.cross
    async function readYeouidoRoads() {
        const url = context.runtime.resolveAsset('assets/yeouido.json');
        const response = await fetch(url, {cache: 'no-cache'});
        if (!response.ok) throw new Error('여의도역 도로망을 읽지 못했습니다. HTTP ' + response.status);
        const data = await response.json();
        // 파일을 만들 때 직접 그려 추가한 구간도 이 예시에서는 모두 예시 도로입니다.
        yeouidoLabels = data.roads.filter(road => road.kind === 'road').map(road => streetNames.get(road.name));
        return data;
    }

    /**
     * 직접 그린 도로를 보존하고 예시의 도로와 연결부를 한 번에 복원합니다.
     *
     * @param {UAnalyRoadNetwork} preset 읽어 온 여의도역 도로망
     * @returns {Promise<void>} 도로망과 선택 모드 복원 작업
     */
    async function createYeouidoRoads(preset) {
        const previous = analysis.getRoads().slice();
        const network = analysis.save();
        const taken = new Set(network.roads.map(road => road.name));
        // 양쪽 파일에서 같은 도로 이름을 쓴 경우 예시 쪽 참조만 함께 변경합니다.
        let prefix = '';
        while (preset.roads.some(road => taken.has(prefix + road.name))) prefix += 'yeouido_';
        if (prefix) {
            for (const road of preset.roads) {
                road.name = prefix + road.name;
                road.intersections = road.intersections.map(name => prefix + name);
                for (const end of road.connections) {
                    end.road = prefix + end.road;
                    end.link = prefix + end.link;
                }
            }
        }
        network.roads.push(...preset.roads);
        await analysis.load(network);
        releaseRoads(previous);
        if (disposed) return;
        rebindInspection();
        sceneWidth = preset.roads.find(road => road.kind === 'road').width;
        if (!previous.length && !state.drawing) state.width = sceneWidth;
    }
    // @example-code:end road.cross

    /**
     * 이전 파일의 단순 십자 교차로와 여의도역 일대의 도로망을 구분합니다.
     *
     * @returns {boolean} 여의도역 사거리 예시의 활성 여부
     */
    function isYeouido() {
        return state.scene === 'cross' && sceneRoads.length >= legacyLabels.length;
    }

    /**
     * 여의도역 예시에서는 도로망의 고유 이름 앞에 도로명을 함께 표시합니다.
     *
     * @param {string} name 도로망에서 사용하는 이름
     * @returns {string} 선택 정보에 표시할 이름
     */
    function getRoadLabel(name) {
        if (!isYeouido()) return name;
        const index = sceneRoads.findIndex(road => road?.name === name);
        const labels = sceneRoads.length === legacyLabels.length ? legacyLabels : yeouidoLabels;
        return labels[index] ? labels[index] + ' (' + name + ')' : name;
    }

    /**
     * 예시 도로의 왕복 폭을 표시할 때 연결부와 중복된 차로 수를 제외합니다.
     *
     * @returns {Array<number>} 오름차순으로 정렬한 편도 차로 수 목록
     */
    function getSceneLanes() {
        const lanes = sceneRoads.filter(road => road?.origin.length >= 2).map(road => road.line);
        return [...new Set(lanes)].sort((a, b) => a - b);
    }

    /**
     * 교체되거나 초기화되어 지도에서 분리된 예제 도로의 자원을 해제합니다.
     *
     * @param {Array<import('@U3dRoadExtension').U3dRoadExtension>} roads 이전 도로와 연결부
     */
    // @example-code:start road.release
    function releaseRoads(roads) {
        for (const road of roads) {
            road.removeAllLine();
            road.geometry.dispose();
            for (const material of road.material) material.dispose();
        }
    }
    // @example-code:end road.release

    /**
     * 선택 모드에서 분석이 강조한 도로 또는 연결부의 정보를 왼쪽 창에 전달합니다.
     *
     * @param {boolean} active 클릭 조회 사용 여부
     */
    function setInspecting(active) {
        if (state.inspecting === active) return;
        state.info = null;
        if (active) {
            // @example-code:start road.info
            analysis.setSelect(true);
            analysis.on('select', event => {
                state.info = analysis.getRoadInfo(event.data.selected);
                inform(state.info?.kind === 'road'
                    ? '편집 탭에서 선택한 도로의 설정을 바꾸거나 삭제할 수 있습니다.'
                    : '연결부의 모양을 바꾸려면 양쪽 도로 중 하나를 선택하세요.');
            });
            // @example-code:end road.info
            // 빈 지도를 클릭하면 선택은 해제되지만 select 이벤트가 발생하지 않습니다.
            clickKey = app.on('click', () => queueMicrotask(() => {
                if (!disposed && state.info && !analysis.getSelected()) clearSelection();
            }));
        } else {
            if (clickKey != null) app.unkey('click', clickKey);
            clickKey = null;
            analysis.setSelect(false);
        }
        state.inspecting = active;
    }

    /** 선택 모드는 유지하고 도로의 강조와 왼쪽 정보 창만 해제합니다. */
    function clearSelection() {
        if (disposed || !state.info) return;
        analysis.clearSelect();
        state.info = null;
        inform('지도에서 도로나 연결부를 클릭하세요.');
    }

    /** 점 입력을 마친 뒤에만 지도 클릭의 용도를 바꿉니다. */
    function toggleInspection() {
        if (disposed || state.busy || analysis.isDrawRoad()) return;
        if (state.drawing) stopDrawing();
        setInspecting(!state.inspecting);
        inform(state.inspecting ? '지도에서 도로나 연결부를 클릭하세요.' : '선택 모드를 종료했습니다.');
    }

    /** 전체 초기화와 예제 종료 시에만 직접 그린 도로까지 정리합니다. */
    function clearRoads() {
        state.drawing = false;
        setInspecting(false);
        // @example-code:start road.reset
        const roads = analysis.getRoads().slice();
        analysis.clearRoad();
        sceneRoads = [];
        state.scene = null;
        releaseRoads(roads);
        // @example-code:end road.reset
    }

    /**
     * 삭제한 도로와 함께 분리된 연결부의 자원도 해제하고 남은 예시의 순서를 보존합니다.
     *
     * @param {Array<import('@U3dRoadExtension').U3dRoadExtension>} previous 삭제 직전의 전체 도로와 연결부
     */
    function releaseRemovedRoads(previous) {
        const remaining = new Set(analysis.getRoads());
        sceneRoads = sceneRoads.map(road => remaining.has(road) ? road : null);
        if (!sceneRoads.some(Boolean)) {
            sceneRoads = [];
            state.scene = null;
        }
        releaseRoads(previous.filter(road => !remaining.has(road)));
    }

    /** 도로망을 일괄 교체하면 분석에서 제거된 선택 이벤트를 다시 등록합니다. */
    function rebindInspection() {
        if (!state.inspecting) return;
        setInspecting(false);
        setInspecting(true);
    }

    /** 교체 대상만 있는 여의도역 예시는 한 번에 비우고, 그 외에는 예시 도로만 분리합니다. */
    function removeSceneRoads() {
        if (!sceneRoads.length) return;
        const previous = analysis.getRoads().slice();
        // 여의도역 도로망 전체가 교체될 때는 도로마다 남은 교차로를 다시 계산하지 않습니다.
        if (isYeouido() && !previous.some(isDrawnRoad)) {
            analysis.clearRoad();
            rebindInspection();
        } else {
            for (let i = sceneRoads.length - 1; i >= 0; i--) {
                if (sceneRoads[i]) analysis.removeRoad(sceneRoads[i]);
            }
        }
        releaseRemovedRoads(previous);
    }

    /**
     * 정보 창을 연 뒤 선택이 바뀌었거나 삭제된 도로에는 편집을 적용하지 않습니다.
     *
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | undefined} 현재 선택한 일반 도로
     */
    function selectedRoad() {
        if (disposed || state.busy || !state.inspecting || state.info?.kind !== 'road') return;
        const road = analysis.getRoad(state.info.name);
        return road === analysis.getSelected() ? road : undefined;
    }

    /**
     * 선택한 도로와 각 상대 도로가 공유하는 교차로를 실제 적용 방식별로 묶습니다.
     *
     * @returns {{signal: Array<string>, priority: Array<string>}} 신호 및 비신호 교차로의 상대 도로명
     */
    function getIntersectionGroups() {
        const groups = {signal: [], priority: []};
        if (!state.info) return groups;
        const road = analysis.getRoad(state.info.name);
        if (!road) return groups;
        for (const name of state.info.intersections) {
            const other = analysis.getRoad(name);
            if (other) groups[road.getIntersectionMode(other)].push(getRoadLabel(name));
        }
        return groups;
    }

    /**
     * 선택한 도로의 설정을 바꾸고 교차로와 연결부 갱신 결과를 정보 창에 반영합니다.
     *
     * @param {{line: number, width: number, color: string, lineWidthScale: number | null, intersectionMode: 'signal' | 'priority' | null}} settings 편도 차로 수, 차로당 폭(m), 노면색, 개별 차선 두께 배율과 교차로 방식
     */
    function editSelectedRoad(settings) {
        const road = selectedRoad();
        if (!road) return;
        const {line, width, color, lineWidthScale, intersectionMode} = settings;
        if (intersectionMode !== null && intersectionMode !== 'signal' && intersectionMode !== 'priority') {
            throw new Error('교차로 방식을 확인하세요.');
        }
        if (!Number.isSafeInteger(line) || line < 1 || (line > 6 && line !== road.line) ||
            !Number.isFinite(width) || width <= 0 || !Number.isFinite(width * line) ||
            typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color) ||
            (lineWidthScale !== null && (!Number.isFinite(lineWidthScale) || lineWidthScale < 0.5 || lineWidthScale > 2))) {
            throw new Error('차로 수와 폭, 노면 색상, 차선 두께를 확인하세요.');
        }
        // @example-code:start road.edit
        const modeChanged = intersectionMode !== road.intersectionMode;
        const lanesChanged = line !== road.line || width !== road.width / road.line;
        if (lanesChanged) road.setLanes(line, width);
        if (color !== road.color) road.setColor(color);
        if (lineWidthScale !== road.lineWidthScale) road.setLineWidthScale(lineWidthScale);
        if (modeChanged) road.setIntersectionMode(intersectionMode);
        state.info = analysis.getRoadInfo(road);
        // @example-code:end road.edit
        if (modeChanged || lanesChanged) traffic.rebuild();
        if (road === analysis.getRoads().findLast(isDrawnRoad)) state.width = state.info.width;
        if (modeChanged) {
            const {signal, priority} = getIntersectionGroups();
            const summary = signal.length || priority.length
                ? '교차 도로 중 신호 ' + signal.length + '개, 비신호 ' + priority.length + '개입니다.'
                : '새로 교차하는 도로에도 이 설정이 적용됩니다.';
            inform(getRoadLabel(road.name) + '의 설정을 적용했습니다. ' + summary);
        } else {
            inform(getRoadLabel(road.name) + '의 설정을 적용했습니다. 선택을 해제하면 원래 불투명도로 표시됩니다.');
        }
    }

    /** 선택한 일반 도로와 그 도로에 접합된 연결부만 제거하고 다음 선택을 준비합니다. */
    function removeSelectedRoad() {
        const road = selectedRoad();
        if (!road) return;
        const label = getRoadLabel(road.name);
        // @example-code:start road.remove
        const previous = analysis.getRoads().slice();
        analysis.removeRoad(road);
        state.info = null;
        releaseRemovedRoads(previous);
        // @example-code:end road.remove
        traffic.rebuild();
        const last = analysis.getRoads().findLast(isDrawnRoad);
        state.width = last ? last.width / last.line : sceneWidth;
        if (!analysis.getRoads().length) setInspecting(false);
        inform(label + ' 도로를 삭제했습니다.');
    }

    /** 현재 예시의 두 도로가 만나는 지점에 실제 적용된 정지선 표시 방식을 안내합니다. */
    function informIntersection() {
        if (sceneRoads.includes(null)) {
            inform('정보 탭에서 남은 도로의 교차로별 신호·비신호 방식을 확인하세요.');
            return;
        }
        const main = sceneRoads[0];
        const yeouido = isYeouido();
        const crossIndex = sceneRoads.length === legacyLabels.length ? 3 : 2;
        const crossing = sceneRoads[yeouido ? crossIndex : 1];
        const priority = main.getIntersectionMode(crossing) === 'priority';
        if (yeouido) {
            if (!priority) {
                inform('여의도역 사거리에는 신호 방식이 적용됩니다. 도로를 선택하면 교차로별 방식을 확인할 수 있습니다.');
                return;
            }
            inform(main.width >= crossing.width
                ? '여의도역 사거리에서는 의사당대로가 주도로입니다. 여의나루로 양쪽 진입부에만 정지선이 표시됩니다.'
                : '여의도역 사거리에서는 여의나루로가 주도로입니다. 의사당대로 양쪽 진입부에만 정지선이 표시됩니다.');
        } else if (state.scene === 'cross') {
            inform(priority ? '부도로 양쪽 진입부에만 정지선을 표시합니다.' : '네 진입 방향에 정지선을 표시합니다.');
        } else {
            inform(priority
                ? '가로로 관통하는 도로가 주도로입니다. 아래에서 진입하는 쪽에만 정지선이 표시됩니다.'
                : 'T자 교차로의 세 진입 방향에 정지선을 표시합니다.');
        }
    }

    /**
     * 여의도역 일대는 도로망 전경이 보이도록 시점을 옮기고 다른 예시에서는 홈으로 돌아갑니다.
     *
     * @param {'join' | 'cross' | 'tee' | null} scene 표시할 예시 또는 초기화 시 null
     */
    function moveToScene(scene) {
        const movement = scene === 'cross'
            ? app.setCameraGeographicPosition(126.9297, 37.52295, 0, 28.5, 0, 1900, 250)
            : app.updateHomePosition();
        movement.catch(() => inform('예시 위치로 이동할 수 없습니다.', true));
    }

    /**
     * 확정된 도로와 그리기 대기 상태를 유지하면서 선택한 예시만 교체합니다.
     *
     * @param {'join' | 'cross' | 'tee'} scene 차로 연결, 여의도역 사거리 또는 T자 교차로
     * @returns {Promise<void>} 예시 교체 결과를 패널에 반영하면 완료되는 작업
     */
    async function showScene(scene) {
        if (disposed || state.busy || analysis.isDrawRoad()) return;
        if (state.scene === scene && (scene !== 'cross' || isYeouido())) {
            moveToScene(scene);
            return;
        }
        state.busy = true;
        // 예시 생성 도중 입력한 도로가 예시 목록에 섞이지 않도록 입력만 잠시 중단합니다.
        if (state.drawing) analysis.removeEventListener();
        let first;
        try {
            inform('도로를 생성하고 있습니다.');
            const preset = scene === 'cross' ? await readYeouidoRoads() : null;
            if (disposed) return;
            removeSceneRoads();
            first = analysis.getRoads().length;
            moveToScene(scene);
            if (scene === 'join') {
                // @example-code:start road.join
                analysis.setRoad([
                    segment(1, [[-126, -30], [-80, 0], [-30, 0]]),
                    segment(2, [[30, 0], [80, 0], [126, 30]])
                ]);
                const [narrow, wide] = analysis.getRoads().slice(-2);
                await analysis.getAbsorption(wide, narrow, ['start', 'end']);
                // @example-code:end road.join
            } else if (scene === 'cross') {
                await createYeouidoRoads(preset);
            } else {
                // @example-code:start road.tee
                analysis.setRoad([
                    segment(2, [[-126, 0], [126, 0]]),
                    segment(2, [[0, -100], [0, 0]])
                ]);
                // @example-code:end road.tee
            }
            if (disposed) return;
            sceneRoads = analysis.getRoads().slice(first);
            // 자동 연결부는 양 끝의 도로와 함께 제거되므로 예시 구분에는 일반 도로만 기록합니다.
            if (scene === 'cross') sceneRoads = sceneRoads.filter(road => road.origin.length >= 2);
            state.scene = scene;
            if (scene === 'join') {
                inform('왼쪽은 편도 1차로, 오른쪽은 편도 2차로입니다. 점선이 시작되는 위치를 확인하세요.');
            } else {
                informIntersection();
            }
        } catch (error) {
            if (disposed) return;
            if (first !== undefined) {
                sceneRoads = analysis.getRoads().slice(first);
                removeSceneRoads();
            }
            inform('도로 생성 실패 · ' + String(error), true);
        } finally {
            state.busy = false;
            if (!disposed) {
                traffic.rebuild();
                if (state.drawing) bindDrawing();
                if (state.info) state.info = analysis.getRoadInfo(analysis.getSelected()) ?? null;
                notify();
            }
        }
    }

    /** 모든 도로와 예시 선택을 지우고 그리기 설정을 기본값으로 되돌립니다. */
    function reset() {
        if (disposed || state.busy) return;
        clearRoads();
        Object.assign(state, defaultInputs);
        traffic.rebuild(true);
        sceneWidth = defaultInputs.width;
        analysis.setIntersectionMode('signal');
        analysis.setLineWidthScale(1);
        inform('모든 도로를 지웠습니다. 예시를 선택하거나 직접 그리기를 시작하세요.');
        moveToScene(null);
    }

    // 예시를 나중에 추가해도 직접 그린 도로 수와 마지막으로 그린 도로가 바뀌지 않게 합니다.
    // @example-code:start road.drawnRoads
    const isDrawnRoad = road => road.origin.length >= 2 && !sceneRoads.includes(road);
    // @example-code:end road.drawnRoads

    /**
     * 다운로드 요청 뒤에 남은 임시 URL과 예약된 정리 작업을 해제합니다.
     *
     * @param {string} url 다운로드에 사용한 Blob URL
     */
    function releaseDownload(url) {
        clearTimeout(downloads.get(url));
        downloads.delete(url);
        URL.revokeObjectURL(url);
    }

    /** 도로망과 함께 현재 예시 종류와 해당 구간 이름을 JSON 파일로 내려받습니다. */
    function save() {
        if (disposed || state.busy || analysis.isDrawRoad()) return;
        // @example-code:start road.export
        const data = analysis.save();
        if (state.scene) {
            data.roadExample = {scene: state.scene, names: sceneRoads.map(road => road?.name ?? null)};
        }
        const json = JSON.stringify(data, null, 2);
        const link = document.createElement('a');
        const url = URL.createObjectURL(new Blob([json], {type: 'application/json'}));
        try {
            link.href = url;
            link.download = 'roads.json';
            link.hidden = true;
            document.body.append(link);
            link.click();
        } finally {
            link.remove();
            // 브라우저가 다운로드를 시작할 때까지 Blob URL을 유지합니다.
            downloads.set(url, setTimeout(() => releaseDownload(url), 1000));
        }
        // @example-code:end road.export
        inform('roads.json 다운로드를 요청했습니다.');
    }

    /**
     * 예시 구분이 없는 파일은 모든 구간을 사용자가 가져온 도로로 보존합니다.
     *
     * @param {UAnalyRoadNetwork & Partial<{roadExample: {scene: string, names: Array<string | null>}}>} data 불러오기에 성공한 도로망 데이터
     */
    function restoreScene(data) {
        sceneRoads = [];
        state.scene = null;
        sceneWidth = defaultInputs.width;
        const {scene, names} = data.roadExample ?? {};
        if (!['join', 'cross', 'tee'].includes(scene) || !Array.isArray(names)) return;
        const counts = scene === 'join' ? [3] : scene === 'cross' ? [2, legacyLabels.length, yeouidoLabels.length] : [2];
        const present = names.filter(name => name !== null);
        if (!counts.includes(names.length) || !present.length || new Set(present).size !== present.length) return;
        const records = new Map(data.roads.map(record => [record.name, record]));
        if (present.some(name => !records.has(name))) return;

        // 연결 예시의 한쪽을 삭제하면 도로 한 개만 남고 연결부 자리도 비어 있어야 합니다.
        const roads = names.map(name => name === null ? null : records.get(name));
        const link = scene === 'join' ? roads.pop() : null;
        if (scene === 'join' && (roads.every(Boolean) ? link?.kind !== 'connection' : link !== null)) return;
        for (const road of roads) {
            if (road === null) continue;
            if (road?.kind !== 'road') return;
            const manual = road.connections.filter(entry => !entry.automatic);
            if (manual.length !== (link ? 1 : 0) || manual.some(entry => entry.link !== link.name)) return;
        }
        sceneRoads = names.map(name => name === null ? null : analysis.getRoad(name));
        state.scene = scene;
        sceneWidth = roads.find(Boolean).width;
    }

    /**
     * JSON에서 예시 구분을 복원하고 마지막으로 그린 도로의 설정으로 편집을 이어갑니다.
     *
     * @param {File} file 도로 예제에서 저장한 JSON 파일
     * @returns {Promise<void>} 복원 결과나 오류를 패널에 반영하면 완료됩니다.
     */
    async function load(file) {
        if (disposed || state.busy || analysis.isDrawRoad()) return;
        if (state.drawing) stopDrawing();
        state.busy = true;
        inform('도로 파일을 불러오고 있습니다.');
        try {
            // @example-code:start road.import
            const data = JSON.parse(await file.text());
            if (disposed) return;
            const previous = analysis.getRoads().slice();
            await analysis.load(data);
            releaseRoads(previous);
            if (disposed) return;
            restoreScene(data);
            traffic.rebuild(true);
            if (isYeouido()) moveToScene(state.scene);
            // @example-code:end road.import
            // 복원 시 분석의 선택 리스너도 해제되므로 현재 조회 모드를 다시 연결합니다.
            const inspecting = state.inspecting;
            setInspecting(false);
            const last = analysis.getRoads().findLast(isDrawnRoad);
            state.width = last ? last.width / last.line : sceneWidth;
            state.lanes = last ? last.line : defaultInputs.lanes;
            const roads = data.roads.filter(road => road.kind === 'road').length;
            const links = data.roads.length - roads;
            if (inspecting && roads) setInspecting(true);
            inform('도로 ' + roads + '개와 연결부 ' + links + '개를 불러왔습니다. 직접 그리기로 이어 그릴 수 있습니다.');
        } catch (error) {
            if (disposed) return;
            const reason = error instanceof SyntaxError ? 'JSON 형식을 확인하세요.' : error?.message || String(error);
            inform('도로를 불러오지 못했습니다. ' + reason, true);
        } finally {
            state.busy = false;
            notify();
        }
    }

    /** 예시와 기존 도로를 유지하고 다음 도로의 시작점을 기다립니다. */
    function startDrawing() {
        if (disposed || state.busy || analysis.isDrawRoad()) return;
        setInspecting(false);
        bindDrawing();
        inform('지도에 시작점을 찍으세요. 같은 도로 안에서는 점 사이를 20 m 이상 띄우세요.');
    }

    /** addRoad가 기존 입력 리스너를 해제하므로 입력을 재개할 때마다 다시 등록합니다. */
    function bindDrawing() {
        // @example-code:start road.draw
        let completed = analysis.getRoads().filter(isDrawnRoad).length;
        analysis.addRoad(state.lanes, state.width);
        state.drawing = true;
        analysis.on('error', event => inform(event.data.message, true));
        analysis.on('click', () => inform('같은 도로의 다음 점은 20 m 이상 떨어뜨려 찍으세요. 마지막 점에서 더블클릭하세요.'));
        analysis.on('dblclick', () => {
            // 더블클릭 콜백 뒤에 엔진이 자동 연결과 교차 관계를 확정합니다.
            cancelAnimationFrame(drawFrame);
            drawFrame = requestAnimationFrame(() => {
                if (!disposed && !state.busy) traffic.rebuild();
            });
            const count = analysis.getRoads().filter(isDrawnRoad).length;
            if (count > completed) {
                completed = count;
                inform('도로 ' + count + '개를 그렸습니다. 지도를 클릭해 다음 도로를 시작하세요.');
            } else {
                inform('도로 한 개에 서로 다른 두 점 이상이 필요합니다. 시작점을 다시 찍으세요.', true);
            }
        });
        // @example-code:end road.draw
    }

    /** 도로 사이에서 지도 입력을 종료하고, 마지막 도로의 실제 차로 폭을 슬라이더에 표시합니다. */
    function stopDrawing() {
        if (!state.drawing || analysis.isDrawRoad()) return;
        analysis.removeEventListener();
        state.drawing = false;
        const last = analysis.getRoads().findLast(isDrawnRoad);
        state.width = last ? last.width / last.line : sceneWidth;
        inform(last ? '마지막 도로의 폭을 조절하거나 도로 추가를 눌러 계속 그리세요.' : '그리기 시작을 눌러 다시 시작하세요.');
    }

    /**
     * 그리기 대기 중에는 다음 도로, 종료 후에는 마지막으로 그린 도로의 폭을 설정합니다.
     * 예시만 있을 때는 예시 도로의 폭을 바꾸고 연결부를 갱신합니다.
     *
     * @param {number} width 차로 한 개의 폭
     */
    function changeWidth(width) {
        state.width = width;
        if (state.drawing) return startDrawing();
        // @example-code:start road.width
        const road = analysis.getRoads().findLast(isDrawnRoad);
        if (road) {
            road.setWidth(width);
        } else {
            sceneWidth = width;
            for (const exampleRoad of sceneRoads) {
                if (exampleRoad?.origin.length >= 2) exampleRoad.setWidth(width);
            }
        }
        // @example-code:end road.width
        traffic.rebuild();
        if (state.info) state.info = analysis.getRoadInfo(analysis.getSelected());
        notify();
    }

    /**
     * 그리기를 중단하지 않고 개별 배율을 지정하지 않은 도로와 새 도로의 차선 두께를 바꿉니다.
     *
     * @param {number} scale 기본 두께에 대한 배율
     */
    function changeLineWidthScale(scale) {
        // @example-code:start road.lineWidth
        analysis.setLineWidthScale(scale);
        // @example-code:end road.lineWidth
        notify();
    }

    /**
     * 그리는 경로와 개별 지정을 유지하며 양쪽 도로 모두 설정이 없는 교차로의 기본 방식을 바꿉니다.
     *
     * @param {'signal' | 'priority'} mode 신호 교차로 또는 비신호 교차로(주도로 우선)
     */
    function changeIntersectionMode(mode) {
        // @example-code:start road.intersectionMode
        analysis.setIntersectionMode(mode);
        // @example-code:end road.intersectionMode
        traffic.rebuild();
        if (!state.error && (state.scene === 'cross' || state.scene === 'tee')) informIntersection();
        else notify();
    }

    await showScene('cross');
    void traffic.load();
    return {
        state, showScene, reset, startDrawing, stopDrawing, changeWidth, changeLineWidthScale,
        changeIntersectionMode, toggleInspection, clearSelection, editSelectedRoad, removeSelectedRoad,
        save, load, getRoadLabel, getSceneLanes, getIntersectionGroups,
        traffic, setSignal: traffic.setSignal, focusSignal: traffic.focus,
        getIntersectionMode: () => analysis.getIntersectionMode(),
        getLineWidthScale: () => analysis.getLineWidthScale(),
        isDrawingRoad: () => analysis.isDrawRoad(),
        getDrawnLanes: () => analysis.getRoads().findLast(isDrawnRoad)?.line,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        cleanup() {
            if (disposed) return;
            disposed = true;
            listeners.clear();
            cancelAnimationFrame(drawFrame);
            traffic.dispose();
            for (const url of downloads.keys()) releaseDownload(url);
            clearRoads();
            analysis.setIntersectionMode(initialIntersectionMode);
            analysis.setLineWidthScale(initialLineWidthScale);
            analysis.deactive();
        }
    };
}

/**
 * 예제 종료 시 클릭 입력과 도로, 예시에서 공유하던 신호등을 정리합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {object} example 도로 예제 상태와 동작
 */
export function dispose(context, example) {
    example?.cleanup();
}
