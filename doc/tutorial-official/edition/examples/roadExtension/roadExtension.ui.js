/**
 * 도로 설정 패널과 지도 왼쪽의 선택 도구, JSON 파일 버튼, 도로 정보와 편집 탭을 연결합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {object} example 도로 예제 상태와 동작
 * @returns {function(): void} 화면 이벤트와 상태 구독을 해제하는 함수
 */
export function initializeUI(context, example) {
    const {root} = context.elements;
    const panel = root.querySelector('#roadExtension-panel');
    const tools = root.querySelector('#roadExtension-tools');
    const infoPanel = root.querySelector('#roadExtension-info');
    const scenes = panel.querySelectorAll('[data-road-scene]');
    const signals = panel.querySelector('[data-road-signals]');
    const {traffic} = example;
    const junction = panel.querySelector('[data-road-junction]');
    const signalModes = panel.querySelectorAll('[data-road-signal-mode]');
    const phaseButtons = panel.querySelector('[data-road-phases]');
    const phaseLabel = panel.querySelector('[data-road-current-phase]');
    const countdown = panel.querySelector('[data-road-countdown]');
    let displayedSites, displayedSite;
    const approach = panel.querySelector('[data-road-approach]');
    const phases = panel.querySelectorAll('[data-road-phase]');
    const focusSignal = panel.querySelector('[data-road-focus-signal]');
    const signalError = panel.querySelector('[data-road-signal-error]');
    const modes = panel.querySelectorAll('[data-road-mode]');
    const modeNote = panel.querySelector('[data-road-mode-note]');
    const lanes = panel.querySelector('[data-road-lanes]');
    const width = panel.querySelector('#roadExtension-width');
    const widthLabel = panel.querySelector('label[for="roadExtension-width"]');
    const widthNote = panel.querySelector('[data-road-width-note]');
    const meters = panel.querySelector('[data-road-meters]');
    const lineWidth = panel.querySelector('#roadExtension-lineWidth');
    const scaleOutput = panel.querySelector('[data-road-scale]');
    const draw = panel.querySelector('[data-road-draw]');
    const reset = panel.querySelector('[data-road-reset]');
    const dimensions = panel.querySelector('[data-road-dimensions]');
    const inspect = tools.querySelector('[data-road-inspect]');
    const save = tools.querySelector('[data-road-save]');
    const load = tools.querySelector('[data-road-load]');
    const fileInput = tools.querySelector('[data-road-file]');
    const status = tools.querySelector('[data-road-status]');
    const info = infoPanel.querySelector('[data-road-info]');
    const dismiss = infoPanel.querySelector('[data-road-dismiss]');
    const tabs = infoPanel.querySelector('[role="tablist"]');
    const infoTab = infoPanel.querySelector('#roadExtension-info-tab');
    const editTab = infoPanel.querySelector('#roadExtension-edit-tab');
    const details = infoPanel.querySelector('#roadExtension-details');
    const linkNote = details.querySelector('[data-road-link-note]');
    const editor = infoPanel.querySelector('#roadExtension-edit');
    const editName = editor.querySelector('[data-road-edit-name]');
    const editForm = editor.querySelector('[data-road-edit]');
    const {laneCount, laneWidth, surfaceColor, lineScale, intersectionMode, totalWidth} = editForm.elements;
    const apply = editForm.querySelector('[type="submit"]');
    const remove = editForm.querySelector('[data-road-remove]');
    const confirmation = editor.querySelector('[data-road-confirm]');
    const cancel = confirmation.querySelector('[data-road-cancel]');
    const confirmDelete = confirmation.querySelector('[data-road-delete]');
    const {state} = example;
    const events = new AbortController();
    const {signal} = events;
    const widthRange = {min: Number(width.min), max: Number(width.max), step: Number(width.step)};
    let previousRoad = null;

    laneCount.append(...Array.from(lanes.options, option => option.cloneNode(true)));
    for (let step = 5; step <= 20; step++) {
        lineScale.add(new Option((step / 10).toFixed(1) + '배', String(step / 10)));
    }

    /**
     * 불러온 파일의 도로 이름을 포함한 모든 값을 텍스트로 표시합니다.
     *
     * @param {HTMLElement} list 표시할 정보 목록
     * @param {string} title 항목 이름
     * @param {string} value 항목 값
     */
    function addRow(list, title, value) {
        const row = document.createElement('div');
        const label = document.createElement('dt');
        const detail = document.createElement('dd');
        label.textContent = title;
        detail.textContent = value;
        row.append(label, detail);
        list.append(row);
    }

    /**
     * 불러온 도로의 차로 수나 차선 두께가 기본 선택지 밖이면 해당 값만 임시로 추가합니다.
     *
     * @param {HTMLSelectElement} select 설정 선택란
     * @param {string} value 선택할 값
     * @param {string} label 임시 선택지 문구
     */
    function selectValue(select, value, label) {
        select.querySelector('[data-imported]')?.remove();
        select.value = value;
        if (select.selectedIndex >= 0) return;
        const option = new Option(label, value, false, true);
        option.dataset.imported = '';
        select.add(option);
    }

    /**
     * 그리기 슬라이더와 편집 입력란에 불러온 차로 폭을 반올림 없이 반영합니다.
     *
     * @param {HTMLInputElement} input 차로 폭 입력란
     * @param {number} value 차로 하나의 폭(m)
     */
    function setWidthInput(input, value) {
        input.min = String(Math.min(widthRange.min, value));
        input.max = String(Math.max(widthRange.max, value));
        input.step = Number.isInteger(value / widthRange.step) ? String(widthRange.step) : 'any';
        input.valueAsNumber = value;
    }

    /**
     * 탭을 옮기거나 선택을 바꾸면 이전 도로의 삭제 확인을 취소합니다.
     *
     * @param {boolean} editing 편집 탭 활성 여부
     */
    function selectTab(editing) {
        infoTab.setAttribute('aria-selected', String(!editing));
        editTab.setAttribute('aria-selected', String(editing));
        infoTab.tabIndex = editing ? -1 : 0;
        editTab.tabIndex = editing ? 0 : -1;
        details.hidden = editing;
        editor.hidden = !editing;
        editForm.hidden = false;
        confirmation.hidden = true;
        tabs.parentElement.scrollTop = 0;
    }

    /** 입력 중인 차로 폭이 유효할 때만 적용 후의 왕복 폭을 표시합니다. */
    function previewWidth() {
        totalWidth.value = laneWidth.validity.valid
            ? (2 * Number(laneCount.value) * laneWidth.valueAsNumber).toFixed(1) + ' m'
            : '—';
    }

    /**
     * 같은 도로의 다른 정보가 갱신되어도 편집 중인 값은 유지합니다.
     *
     * @param {boolean} locked 도로 변경을 잠시 막아야 하는지 여부
     */
    function syncEditor(locked) {
        const road = state.info;
        const previous = previousRoad;
        previousRoad = road;
        const changed = previous?.name !== road?.name || previous?.kind !== road?.kind;
        if (changed) selectTab(false);
        editTab.disabled = road?.kind !== 'road';
        linkNote.hidden = !editTab.disabled;
        if (editTab.disabled) return;

        editName.textContent = example.getRoadLabel(road.name);
        if (changed || previous.line !== road.line) {
            selectValue(laneCount, String(road.line), '편도 ' + road.line + '차로');
        }
        if (changed || previous.width !== road.width) setWidthInput(laneWidth, road.width);
        if (changed || previous.color !== road.color) surfaceColor.value = road.color;
        if (changed || previous.lineWidthScale !== road.lineWidthScale) {
            const scale = road.lineWidthScale;
            selectValue(lineScale, scale == null ? '' : String(scale), scale + '배');
        }
        if (changed || previous.intersectionMode !== road.intersectionMode) {
            intersectionMode.value = road.intersectionMode ?? '';
        }
        apply.disabled = remove.disabled = confirmDelete.disabled = locked;
        previewWidth();
    }

    /**
     * 일반 도로는 개별 설정을, 연결부는 양쪽 도로의 폭과 차로 수를 표시합니다.
     *
     * @param {boolean} locked 도로 변경을 잠시 막아야 하는지 여부
     */
    function showRoadInfo(locked) {
        const road = state.info;
        infoPanel.hidden = !road;
        info.replaceChildren();
        syncEditor(locked);
        if (!road) return;
        const link = road.kind === 'connection';
        const ends = {start: '시작점', end: '끝점'};
        addRow(info, link ? '연결부 이름' : '도로 이름', example.getRoadLabel(road.name));
        if (!link) {
            addRow(info, '차로 수', '편도 ' + road.line + '차로 · 왕복 ' + (road.line * 2) + '차로');
            addRow(info, '차로 하나의 폭', road.width + ' m');
            addRow(info, '왕복 도로 폭', (2 * road.line * road.width).toFixed(1) + ' m');
            addRow(info, '노면 색상', road.color);
        }
        addRow(info, '차선 두께', road.lineWidthScale == null
            ? scaleOutput.value + ' (전체 설정)' : road.lineWidthScale + '배 (개별 설정)');
        if (!road.connections.length) addRow(info, '연결 도로', '없음');
        for (const entry of road.connections) {
            const target = example.getRoadLabel(entry.road) + ' ' + ends[entry.otherEnd];
            const method = entry.automatic ? '자동' : '수동';
            const lanes = '편도 ' + entry.line + '차로 · ' + entry.width + ' m';
            const details = link ? lanes : entry.link + ' · ' + lanes;
            addRow(info, ends[entry.end] + ' · ' + method, target + '\n' + details);
        }
        const setting = road.intersectionMode == null ? '전체 설정 사용' :
            (road.intersectionMode === 'priority' ? '비신호(주도로 우선)' : '신호');
        addRow(info, '교차로 설정', setting);
        const {signal: signalRoads, priority: priorityRoads} = example.getIntersectionGroups();
        if (!signalRoads.length && !priorityRoads.length) addRow(info, '교차 도로', '없음');
        if (signalRoads.length) addRow(info, '신호 교차로', signalRoads.join(', '));
        if (priorityRoads.length) addRow(info, '비신호 교차로', priorityRoads.join(', '));
    }

    /** 현재 대상의 차로 수로 슬라이더에서 선택한 왕복 폭을 미리 보여 줍니다. */
    function showWidths() {
        const value = width.valueAsNumber;
        meters.value = Number(value.toFixed(3)) + ' m';
        const targetLanes = state.drawing ? state.lanes : example.getDrawnLanes();
        const counts = targetLanes || !state.scene ? [targetLanes ?? state.lanes] : example.getSceneLanes();
        dimensions.replaceChildren();
        for (const count of counts) {
            addRow(dimensions, '편도 ' + count + '차로', (2 * count * value).toFixed(1) + ' m');
        }
    }

    /** 차로 폭 계산과 별개로 현재 차선 두께 배율을 표시합니다. */
    function showLineWidthScale() {
        const scale = example.getLineWidthScale();
        const standardStep = Number.isInteger(scale * 10);
        lineWidth.step = standardStep ? '0.1' : 'any';
        lineWidth.valueAsNumber = scale;
        scaleOutput.value = (standardStep ? scale.toFixed(1) : Number(scale.toFixed(3))) + '배';
        lineWidth.setAttribute('aria-valuetext', scaleOutput.value);
    }

    /** 자동 신호 주기가 바뀌어도 펼쳐 둔 선택 목록과 도로 편집 입력은 유지합니다. */
    function renderSignals() {
        const {junctions, selected, approach: index, error} = traffic.state;
        const site = traffic.current();
        signals.hidden = !site;
        signalError.hidden = !error;
        signalError.textContent = error;
        if (displayedSites !== junctions) {
            displayedSites = junctions;
            junction.replaceChildren(...junctions.map((item, i) => new Option(item.label, String(i))));
            junction.value = String(selected);
        }
        if (displayedSite !== site) {
            displayedSite = site;
            approach.replaceChildren(...(site?.approaches ?? []).map((arm, i) => new Option(arm.label, String(i))));
            approach.value = String(index);
        }
        if (!site) return;
        const locked = state.busy || example.isDrawingRoad();
        junction.disabled = approach.disabled = focusSignal.disabled = locked;
        for (const button of signalModes) {
            button.disabled = locked;
            button.setAttribute('aria-pressed', String((button.dataset.roadSignalMode === 'auto') === site.automatic));
        }
        phaseButtons.hidden = site.automatic;
        const value = site.approaches[index].value;
        for (const button of phases) {
            const active = button.dataset.roadPhase === value;
            button.disabled = locked;
            button.setAttribute('aria-pressed', String(active));
            if (active) phaseLabel.textContent = button.textContent;
        }
        phaseLabel.dataset.value = value;
        if (site.automatic) {
            const seconds = traffic.secondsUntilChange(site, site.approaches[index]);
            countdown.textContent = seconds === undefined ? '변경 예정 없음' : '신호 변경까지 ' + seconds + '초';
        } else {
            countdown.textContent = '진입 방향별 수동 조절';
        }
    }

    /** 아직 확정하지 않은 점이 있으면 예시 교체를 잠시 막고 전체 초기화는 허용합니다. */
    function render() {
        const locked = state.busy || example.isDrawingRoad();
        const hasDrawnRoad = Boolean(example.getDrawnLanes());
        for (const button of scenes) {
            button.setAttribute('aria-pressed', String(button.dataset.roadScene === state.scene));
            button.disabled = locked;
        }
        renderSignals();
        const mode = example.getIntersectionMode();
        for (const button of modes) {
            button.setAttribute('aria-pressed', String(button.dataset.roadMode === mode));
            button.disabled = state.busy;
        }
        modeNote.textContent = mode === 'priority'
            ? '두 도로 모두 전체 설정을 쓰면 부도로 진입부에만 정지선을 표시합니다. 개별 설정은 편집 탭에서 바꿀 수 있습니다.'
            : '두 도로 모두 전체 설정을 쓰면 모든 진입 방향에 정지선을 표시합니다. 개별 설정은 편집 탭에서 바꿀 수 있습니다.';
        reset.disabled = lineWidth.disabled = state.busy;
        draw.disabled = lanes.disabled = width.disabled = load.disabled = locked;
        inspect.disabled = save.disabled = locked || (!state.scene && !hasDrawnRoad);
        inspect.setAttribute('aria-pressed', String(state.inspecting));
        inspect.setAttribute('aria-expanded', String(Boolean(state.info)));
        draw.textContent = state.drawing ? '그리기 종료' : (hasDrawnRoad ? '도로 추가' : '그리기 시작');
        widthLabel.textContent = state.drawing || (!state.scene && !hasDrawnRoad) ? '다음 도로의 차로 폭' :
            (hasDrawnRoad ? '마지막으로 그린 도로의 차로 폭' : '예시 전체의 차로 폭');
        widthNote.hidden = state.drawing || !state.scene || hasDrawnRoad;
        selectValue(lanes, String(state.lanes), '편도 ' + state.lanes + '차로');
        setWidthInput(width, state.width);
        showWidths();
        showLineWidthScale();
        showRoadInfo(locked);
        status.toggleAttribute('data-error', state.error);
        status.textContent = state.message;
    }

    /**
     * 도로 조작 중 발생한 오류를 현재 패널에서 안내합니다.
     *
     * @param {function(): unknown} action 지도에 적용할 동작
     */
    async function run(action) {
        try {
            await action();
        } catch (error) {
            if (signal.aborted) return;
            state.error = true;
            state.message = String(error);
            render();
        }
    }

    const unsubscribe = example.subscribe(render);
    const unsubscribeSignals = traffic.subscribe(renderSignals);
    junction.addEventListener('change', () => {
        traffic.state.selected = Number(junction.value);
        traffic.state.approach = 0;
        renderSignals();
        run(example.focusSignal);
    }, {signal});
    approach.addEventListener('change', () => {
        traffic.state.approach = Number(approach.value);
        renderSignals();
        run(example.focusSignal);
    }, {signal});
    for (const button of signalModes) {
        button.addEventListener('click', () => traffic.setAutomatic(button.dataset.roadSignalMode === 'auto'), {signal});
    }
    focusSignal.addEventListener('click', () => run(example.focusSignal), {signal});
    for (const button of phases) {
        button.addEventListener('click', () => run(() => example.setSignal(button.dataset.roadPhase)), {signal});
    }
    for (const button of scenes) {
        button.addEventListener('click', () => run(() => example.showScene(button.dataset.roadScene)), {signal});
    }
    for (const button of modes) {
        button.addEventListener('click', () => run(() => example.changeIntersectionMode(button.dataset.roadMode)), {signal});
    }
    lanes.addEventListener('change', () => {
        state.lanes = Number(lanes.value);
        if (state.drawing) run(example.startDrawing);
        else showWidths();
    }, {signal});
    width.addEventListener('input', showWidths, {signal});
    width.addEventListener('change', () => run(() => example.changeWidth(width.valueAsNumber)), {signal});
    lineWidth.addEventListener('input', () => run(() => example.changeLineWidthScale(lineWidth.valueAsNumber)), {signal});
    inspect.addEventListener('click', () => run(() => {
        example.toggleInspection();
        // 작은 화면에서는 설정 패널이 지도와 선택 정보를 덮습니다.
        if (state.inspecting && panel.classList.contains('open') && window.matchMedia('(max-width: 760px)').matches) {
            window.toggleExamplePanel?.(panel.id, false);
        }
    }), {signal});
    dismiss.addEventListener('click', () => run(() => {
        example.clearSelection();
        inspect.focus({preventScroll: true});
    }), {signal});
    infoTab.addEventListener('click', () => selectTab(false), {signal});
    editTab.addEventListener('click', () => selectTab(true), {signal});
    tabs.addEventListener('keydown', event => {
        if (editTab.disabled || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const editing = event.key === 'End' || (event.key !== 'Home' && event.target === infoTab);
        selectTab(editing);
        (editing ? editTab : infoTab).focus();
    }, {signal});
    editForm.addEventListener('input', previewWidth, {signal});
    editForm.addEventListener('submit', event => {
        event.preventDefault();
        if (apply.disabled || editor.hidden || editForm.hidden) return;
        run(() => example.editSelectedRoad({
            line: Number(laneCount.value),
            width: laneWidth.valueAsNumber,
            color: surfaceColor.value,
            lineWidthScale: lineScale.value === '' ? null : Number(lineScale.value),
            intersectionMode: intersectionMode.value || null
        }));
    }, {signal});
    remove.addEventListener('click', () => {
        editForm.hidden = true;
        confirmation.hidden = false;
        cancel.focus();
    }, {signal});
    cancel.addEventListener('click', () => {
        selectTab(true);
        remove.focus();
    }, {signal});
    confirmation.addEventListener('keydown', event => {
        if (event.key === 'Escape') cancel.click();
    }, {signal});
    confirmDelete.addEventListener('click', () => run(() => {
        if (confirmation.hidden) return;
        example.removeSelectedRoad();
        if (!state.info) (inspect.disabled ? load : inspect).focus({preventScroll: true});
    }), {signal});
    save.addEventListener('click', () => run(example.save), {signal});
    load.addEventListener('click', () => fileInput.click(), {signal});
    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        // 같은 파일을 수정해 다시 선택해도 change 이벤트가 발생하도록 비웁니다.
        fileInput.value = '';
        if (file && !load.disabled) run(() => example.load(file));
    }, {signal});
    draw.addEventListener('click', () => run(state.drawing ? example.stopDrawing : example.startDrawing), {signal});
    reset.addEventListener('click', () => run(example.reset), {signal});
    render();

    return function cleanupRoadPanel() {
        events.abort();
        unsubscribe();
        unsubscribeSignals();
    };
}
