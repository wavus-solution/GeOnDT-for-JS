/**
 * 측정 입력·결과·모델 표시를 예제 패널에 연결합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {object} example 예제 동작
 * @returns {function(): void} 이벤트와 구독 정리 함수
 */
export function initializeUI(context, example) {
    const root = context.elements.root, controller = new AbortController();
    const signal = controller.signal, status = root.querySelector('[data-depth-status]');
    const targetWarning = root.querySelector('[data-depth-target-warning]');
    const results = root.querySelector('[data-depth-results]'), layers = root.querySelector('[data-depth-layers]');
    let error = '';
    /**
     * 숫자 또는 누락 값을 단위에 맞춰 표기합니다.
     *
     * @param {number|undefined} value 수치
     * @param {number} [digits=2] 소수 자릿수
     * @returns {string} 표시 문자열
     */
    function format(value, digits = 2) {return Number.isFinite(value) ? value.toFixed(digits) : '—';}
    /**
     * 동작 실패를 패널에 알리고 비동기 처리 이후 종료된 UI 갱신을 막습니다.
     *
     * @param {function(): *} action 예제 조작
     */
    async function run(action) {
        error = '';
        try {await action();}
        catch (cause) {error = cause instanceof Error ? cause.message : String(cause);}
        if (!signal.aborted) render();
    }
    /** 현재 설정과 완료 결과를 안전한 텍스트 노드로 표시합니다. */
    function render() {
        const state = example.readState();
        status.textContent = error || state.message; status.dataset.error = String(Boolean(error));
        targetWarning.textContent = state.targetWarning; targetWarning.hidden = !state.targetWarning;
        root.querySelector('[data-depth-start]').textContent = state.drawing ? '측정 다시 시작' : '측정 시작';
        root.querySelector('[data-depth-cancel]').disabled = !state.drawing;
        root.querySelectorAll('[data-depth-type]').forEach(button => {button.setAttribute('aria-pressed', String(button.dataset.depthType === state.mode));});
        root.querySelector('[data-depth-target]').value = state.target;
        root.querySelector('[data-depth-underground]').checked = state.underground;
        root.querySelectorAll('[data-depth-label]').forEach(input => {input.checked = state.labels[Number(input.dataset.depthLabel)];});
        for (const [kind, value] of Object.entries(state.opacity)) {
            root.querySelector('[data-depth-opacity-enable="' + kind + '"]').checked = value.enabled;
            const range = root.querySelector('[data-depth-opacity="' + kind + '"]');
            range.value = String(Math.round(value.value * 100)); range.disabled = !value.enabled;
            root.querySelector('[data-depth-opacity-value="' + kind + '"]').textContent = Math.round(value.value * 100) + '%';
        }
        for (const layer of state.layers) {
            let row = layers.querySelector('[data-depth-layer-row="' + layer.id + '"]');
            if (!row) {
                row = document.createElement('div'); row.className = 'depth-layer'; row.dataset.depthLayerRow = layer.id;
                const label = document.createElement('label'); label.className = 'depth-check';
                const input = document.createElement('input'); input.type = 'checkbox'; input.dataset.depthLayer = layer.id;
                label.append(input, document.createTextNode(layer.label));
                const info = document.createElement('p'); info.className = 'depth-note'; info.setAttribute('role', 'status');
                row.append(label, info); layers.append(row);
            }
            row.querySelector('input').checked = layer.visible;
            row.querySelector('p').textContent = layer.status === 'error' ? '불러오기 실패 · ' + layer.error
                : (layer.visible ? '표시 켜짐 · ' : '표시 꺼짐 · ') + ({idle: '생성 전', loading: '준비 중', ready: '준비됨'}[layer.status] || layer.status);
        }
        root.querySelector('[data-depth-count]').textContent = state.results.length + '건';
        root.querySelector('[data-depth-empty]').hidden = state.results.length > 0;
        const opened = new Set([...results.querySelectorAll('details[open]')].map(item => item.dataset.depthResult));
        results.replaceChildren(...state.results.map(result => {
            const card = document.createElement('div'); card.className = 'depth-result';
            const details = document.createElement('details'); details.dataset.depthResult = result.id; details.open = opened.has(result.id);
            const summary = document.createElement('summary');
            summary.textContent = '측정 ' + result.number + ' · ' + format(result.length) + ' m · ' + (result.mode === 'base' ? '기본형' : '확장형');
            details.append(summary);
            result.points.forEach((point, index) => {
                const section = document.createElement('section'); section.className = 'depth-point';
                const title = document.createElement('strong'); title.textContent = '지점 ' + (index + 1);
                const list = document.createElement('dl');
                for (const [label, value] of [['경도 / 위도', format(point.x, 6) + ' / ' + format(point.y, 6)],
                    ['지점 고도 (m)', format(point.z)], ['지형과의 높이 차 (m)', format(point.fromTerrain)], ['이전 지점 거리 (m)', format(point.fromPrePoint)]]) {
                    const term = document.createElement('dt'), description = document.createElement('dd');
                    term.textContent = label; description.textContent = value; list.append(term, description);
                }
                section.append(title, list); details.append(section);
            });
            const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'depth-button depth-delete';
            remove.dataset.depthRemove = result.id; remove.dataset.apiHelp = 'depth.remove'; remove.textContent = '삭제';
            remove.setAttribute('aria-label', '측정 ' + result.number + ' 삭제');
            card.append(details, remove); return card;
        }));
    }
    root.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button || !root.contains(button)) return;
        if (button.hasAttribute('data-depth-type')) run(() => example.setType(button.dataset.depthType));
        else if (button.hasAttribute('data-depth-start')) run(() => example.start());
        else if (button.hasAttribute('data-depth-cancel')) run(() => example.cancel());
        else if (button.hasAttribute('data-depth-clear')) run(() => example.clear());
        else if (button.hasAttribute('data-depth-remove')) run(() => example.remove(button.dataset.depthRemove));
    }, {signal});
    root.addEventListener('change', event => {
        const input = event.target;
        if (input.matches('[data-depth-target]')) run(() => example.setTarget(input.value));
        else if (input.matches('[data-depth-label]')) run(() => example.setLabels([...root.querySelectorAll('[data-depth-label]')].map(item => item.checked)));
        else if (input.matches('[data-depth-underground]')) run(() => example.setUnderground(input.checked));
        else if (input.matches('[data-depth-layer]')) run(() => example.setLayerVisible(input.dataset.depthLayer, input.checked));
        else if (input.matches('[data-depth-opacity-enable]')) {
            const kind = input.dataset.depthOpacityEnable;
            run(() => example.setOpacity(kind, input.checked, Number(root.querySelector('[data-depth-opacity="' + kind + '"]').value) / 100));
        }
    }, {signal});
    root.addEventListener('input', event => {
        const input = event.target;
        if (input.matches('[data-depth-opacity]')) {
            const kind = input.dataset.depthOpacity;
            run(() => example.setOpacity(kind, root.querySelector('[data-depth-opacity-enable="' + kind + '"]').checked, Number(input.value) / 100));
        }
    }, {signal});
    root.querySelector('[data-depth-coordinate-form]').addEventListener('submit', event => {
        event.preventDefault();
        run(() => {
            const points = [0, 1].map(index => Object.fromEntries(['x', 'y', 'z'].map(axis => {
                const input = root.querySelector('[data-depth-coordinate="' + index + '-' + axis + '"]');
                if (!input.value.trim()) {input.focus(); throw new Error('두 지점의 경도·위도·높이를 모두 입력하세요.');}
                return [axis, Number(input.value)];
            })));
            example.addCoordinates(points);
        });
    }, {signal});
    const unsubscribe = example.subscribe(render);
    render();
    return () => {controller.abort(); unsubscribe();};
}
