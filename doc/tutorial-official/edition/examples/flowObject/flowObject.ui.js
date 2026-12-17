const FLOW_FIELDS = {
    COLOR_BAND: ['softness', 'bandLength', 'bandNum', 'bandGap', 'autoNum'],
    COLOR_FILL: ['softness', 'isWave'],
    ARROW: ['bandLength', 'bandNum', 'bandGap', 'autoNum', 'aroundRepeat', 'arrowWidth']
};

/**
 * 왼쪽 정보 창, 배선 파일 버튼, 하단 재생 바를 예제 동작과 연결합니다.
 * 경로 종료 키를 관리하며 종료 시 이벤트, 구독 및 다운로드 리소스를 정리합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {object} example 예제 동작
 * @returns {function(): void} DOM 이벤트·상태 구독 정리 함수
 */
export function initializeUI(context, example) {
    const root = context.elements.root;
    const controller = new AbortController();
    const signal = controller.signal;
    const panel = root.querySelector('#flowObject-panel');
    const playback = root.querySelector('[data-flow-playback]');
    const settings = root.querySelector('[data-flow-settings]');
    const settingsTitle = settings.querySelector('[data-flow-settings-title]');
    const settingsTabs = settings.querySelector('[data-flow-settings-tabs]');
    const tabs = [...settingsTabs.querySelectorAll('[data-flow-settings-tab]')];
    const stylePane = settings.querySelector('[data-flow-settings-pane="style"]');
    const connectionsPane = settings.querySelector('[data-flow-settings-pane="connections"]');
    const settingsMessage = settings.querySelector('[data-flow-settings-message]');
    const sampleButton = root.querySelector('[data-flow-action="load-sample"]');
    const loadButton = root.querySelector('[data-flow-action="load-wiring"]');
    const wiringInput = root.querySelector('[data-flow-wiring-file]');
    const selectModeButton = root.querySelector('[data-flow-mode="select"]');
    const downloadTimers = new Map();
    let selectedId = null;
    let settingsTarget = null;
    let activeSettingsTab = 'style';
    const form = settings.querySelector('[data-flow-form]');
    const optionsFields = [...form.querySelectorAll('[data-flow-option]')];
    const type = form.querySelector('[data-flow-option="flowType"]');
    const status = root.querySelector('[data-flow-status]');
    const message = root.querySelector('[data-flow-message]');
    const properties = connectionsPane.querySelector('[data-flow-properties]');
    const inputHeading = connectionsPane.querySelector('#flowObject-inputs-heading');
    const viaHeading = connectionsPane.querySelector('#flowObject-via-heading');
    const outputHeading = connectionsPane.querySelector('#flowObject-outputs-heading');
    const inputs = connectionsPane.querySelector('[data-flow-inputs]');
    const via = connectionsPane.querySelector('[data-flow-via]');
    const outputs = connectionsPane.querySelector('[data-flow-outputs]');
    const actions = {
        clear: () => example.clear(), delete: () => example.deleteSelected(),
        'load-sample': () => example.loadSample(),
        'load-wiring': () => wiringInput.click(),
        'save-wiring': saveWiring,
        start: () => example.start(), pause: () => example.pause(),
        resume: () => example.resume(), reset: () => example.stop()
    };

    function syncPanelVisibility() {
        const open = panel.classList.contains('open');
        playback.hidden = !open;
        settings.hidden = !open || !settingsTarget;
    }

    function activateSettingsTab(name) {
        activeSettingsTab = name;
        for (const tab of tabs) {
            const active = tab.dataset.flowSettingsTab === name;
            tab.setAttribute('aria-selected', String(active));
            tab.tabIndex = active ? 0 : -1;
        }
        stylePane.hidden = name !== 'style';
        connectionsPane.hidden = name !== 'connections';
    }

    function showSettingsView(name, hasTabs) {
        settingsTabs.hidden = !hasTabs;
        for (const [index, pane] of [stylePane, connectionsPane].entries()) {
            if (hasTabs) {
                pane.setAttribute('role', 'tabpanel');
                pane.setAttribute('aria-labelledby', tabs[index].id);
            } else {
                pane.removeAttribute('role');
                pane.removeAttribute('aria-labelledby');
            }
        }
        activateSettingsTab(name);
        syncPanelVisibility();
    }

    function openPipeSettings(pipe) {
        const values = example.readPipeOptions(pipe.uuid);
        if (!values) return;
        const nextTab = settingsTarget?.kind === 'pipe' ? activeSettingsTab : 'style';
        settingsTarget = {uuid: pipe.uuid, kind: 'pipe'};
        settingsTitle.textContent = `${pipe.name} 설정`;
        settingsMessage.textContent = '';
        for (const input of optionsFields) {
            const key = input.dataset.flowOption;
            const value = key.startsWith('flowStyle.') ? values.flowStyle[key.slice(10)] : values[key];
            if (input.type === 'checkbox') input.checked = Boolean(value);
            else input.value = value?.getHexString ? `#${value.getHexString()}` : String(value);
        }
        updateFields();
        showSettingsView(nextTab, true);
    }

    function openPadInfo(pad) {
        settingsTarget = {uuid: pad.uuid, kind: 'pad'};
        settingsTitle.textContent = `${pad.name} 연결 정보`;
        showSettingsView('connections', false);
    }

    function closeSettings() {
        settingsTarget = null;
        syncPanelVisibility();
    }

    function dismissSettings() {
        closeSettings();
        selectModeButton.focus();
    }

    function releaseDownload(url) {
        clearTimeout(downloadTimers.get(url));
        downloadTimers.delete(url);
        URL.revokeObjectURL(url);
    }

    function saveWiring() {
        const json = JSON.stringify(example.exportWiring(), null, 2);
        const link = document.createElement('a');
        const url = URL.createObjectURL(new Blob([json], {type: 'application/json'}));
        link.href = url;
        link.download = 'flowObject.json';
        link.hidden = true;
        try {
            document.body.append(link);
            link.click();
        } finally {
            link.remove();
            // 브라우저가 다운로드를 시작할 때까지 Blob URL을 유지합니다.
            downloadTimers.set(url, setTimeout(() => releaseDownload(url), 1000));
        }
        message.textContent = 'flowObject.json 다운로드를 요청했습니다.';
    }

    async function loadWiring() {
        const file = wiringInput.files?.[0];
        wiringInput.value = '';
        if (!file || loadButton.disabled) return;
        loadButton.disabled = true;
        message.textContent = '배선 파일을 읽는 중입니다.';
        try {
            const json = await file.text();
            if (signal.aborted) return;
            example.importWiring(JSON.parse(json));
        } catch (error) {
            if (!signal.aborted) {
                const reason = error instanceof SyntaxError ? 'JSON 형식을 확인하십시오.' : error?.message || String(error);
                message.textContent = `배선 파일을 불러오지 못했습니다. ${reason}`;
            }
        } finally {
            if (!signal.aborted) loadButton.disabled = false;
        }
    }

    function connectionButton(item) {
        const element = document.createElement('button');
        element.type = 'button';
        element.className = 'flowObject-chip';
        element.dataset.flowGeometry = item.uuid;
        element.textContent = item.name;
        return element;
    }
    function fillConnections(list, items) {
        if (items.length) list.replaceChildren(...items.map(connectionButton));
        else list.textContent = '없음';
    }
    function addProperty(key, value) {
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = key;
        description.textContent = typeof value === 'object' ? JSON.stringify(value) : String(value);
        properties.append(term, description);
    }
    function render(selectionRequested = false) {
        const state = example.readState();
        status.textContent = state.status;
        message.textContent = state.message;
        sampleButton.disabled = state.hasWiring;
        for (const mode of root.querySelectorAll('[data-flow-mode]')) {
            const active = mode.dataset.flowMode === state.mode;
            mode.classList.toggle('is-active', active);
            mode.setAttribute('aria-pressed', String(active));
        }
        root.querySelector('[data-flow-action="delete"]').disabled = !state.selected;
        const selected = state.selected;
        const nextSelectedId = selected?.uuid ?? null;
        if (nextSelectedId !== selectedId || selectionRequested) {
            selectedId = nextSelectedId;
            if (selected && settingsTarget?.uuid !== selected.uuid) {
                if (selected.linkId) openPipeSettings(selected);
                else openPadInfo(selected);
            } else if (!selected && settingsTarget?.uuid) closeSettings();
        }
        if (!selected) return;

        properties.replaceChildren();
        for (const [key, value] of Object.entries(selected.properties)) addProperty(key, value);
        if (selected.linkId) {
            inputHeading.textContent = '시작 패드';
            viaHeading.textContent = '경유 패드';
            outputHeading.textContent = '끝 패드';
            addProperty('연결 식별자', selected.linkId);
            fillConnections(inputs, selected.start ? [selected.start] : []);
            fillConnections(outputs, selected.end ? [selected.end] : []);
        } else {
            inputHeading.textContent = '입력 전선';
            viaHeading.textContent = '경유 전선';
            outputHeading.textContent = '출력 전선';
            if (selected.nodeId) addProperty('노드 식별자', selected.nodeId);
            fillConnections(inputs, selected.inputs);
            fillConnections(outputs, selected.outputs);
        }
        fillConnections(via, selected.via);
    }
    function updateFields() {
        for (const row of form.querySelectorAll('[data-flow-field]')) {
            row.hidden = !FLOW_FIELDS[type.value].includes(row.dataset.flowField);
            for (const input of row.querySelectorAll('input')) input.disabled = row.hidden;
        }
    }
    root.addEventListener('click', async event => {
        const element = event.target.closest('button');
        if (!element || !root.contains(element)) return;
        try {
            const action = element.dataset.flowAction;
            if (element.dataset.flowMode) {
                example.setMode(element.dataset.flowMode);
                if (element.dataset.flowMode !== 'select' && settingsTarget?.uuid) closeSettings();
            } else if (element.dataset.flowGeometry && connectionsPane.contains(element)) {
                await example.focusGeometry(element.dataset.flowGeometry);
            } else if (action === 'close-settings') dismissSettings();
            else actions[action]?.();
        } catch (error) { if (!signal.aborted) message.textContent = error?.message || String(error); }
    }, {signal});
    wiringInput.addEventListener('change', loadWiring, {signal});
    settingsTabs.addEventListener('click', event => {
        const tab = event.target.closest('[data-flow-settings-tab]');
        if (tab) activateSettingsTab(tab.dataset.flowSettingsTab);
    }, {signal});
    settingsTabs.addEventListener('keydown', event => {
        const current = tabs.indexOf(event.target);
        if (current === -1) return;
        let next;
        switch (event.key) {
            case 'ArrowLeft': next = (current + tabs.length - 1) % tabs.length; break;
            case 'ArrowRight': next = (current + 1) % tabs.length; break;
            case 'Home': next = 0; break;
            case 'End': next = tabs.length - 1; break;
            default: return;
        }
        event.preventDefault();
        activateSettingsTab(tabs[next].dataset.flowSettingsTab);
        tabs[next].focus();
    }, {signal});
    settings.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        dismissSettings();
    }, {signal});
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (settingsTarget?.kind !== 'pipe') return;
        const next = {flowStyle: {}};
        for (const input of optionsFields) {
            if (input.disabled) continue;
            const value = input.type === 'checkbox' ? input.checked : input.type === 'number' ? Number(input.value) : input.value;
            const key = input.dataset.flowOption;
            if (key.startsWith('flowStyle.')) next.flowStyle[key.slice(10)] = value;
            else next[key] = value;
        }
        try {
            example.applyPipeOptions(settingsTarget.uuid, next);
            settingsMessage.textContent = '선택한 파이프에 적용했습니다.';
        } catch (error) { settingsMessage.textContent = error.message || String(error); }
    }, {signal});
    type.addEventListener('change', updateFields, {signal});
    document.addEventListener('keydown', event => {
        if ((event.key !== 'Enter' && event.key !== 'Escape') || event.defaultPrevented || event.isComposing || event.repeat
            || !panel.classList.contains('open')) return;
        if (event.target.closest('input, select, textarea, button, [contenteditable]')) return;
        const state = example.readState();
        if (state.mode !== 'pipe' || !state.drawing) return;
        event.preventDefault();
        example.cancelDraft();
    }, {signal});
    // 공통 Runtime이 객체 패널을 닫을 때 설정 패널과 재생 바도 함께 숨깁니다.
    const panelObserver = new MutationObserver(syncPanelVisibility);
    panelObserver.observe(panel, {attributes: true, attributeFilter: ['class']});
    const unsubscribe = example.subscribe(render);
    render();
    updateFields();
    syncPanelVisibility();
    return () => {
        controller.abort();
        panelObserver.disconnect();
        closeSettings();
        playback.hidden = true;
        loadButton.disabled = false;
        for (const url of downloadTimers.keys()) releaseDownload(url);
        unsubscribe();
    };
}
