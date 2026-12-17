/**
 * 파일 작업실과 실제 형상·재질·애니메이션 정보를 뷰어 동작에 연결합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 예제 런타임
 * @param {object} example 파일 분석과 레이어 수명을 관리하는 뷰어
 * @returns {() => void} 이벤트와 상태 구독을 해제하는 함수
 */
export function initializeUI(context, example) {
    const root = context.elements.root, controller = new AbortController(), signal = controller.signal;
    const find = selector => root.querySelector(selector);
    const workbench = find('[data-lv-workbench]'), input = find('[data-lv-file-input]');
    const standalone = context.runtime?.standalone === true;
    const intro = find('[data-lv-viewer-intro]'), guideLink = find('[data-lv-official-guide]');
    const guideHome = guideLink?.parentElement;
    const viewerLink = find('[data-lv-open-data-viewer]');
    if(viewerLink) viewerLink.hidden = standalone;
    if(standalone && intro){
        intro.hidden = false;
        const version = find('[data-lv-sdk-version]');
        if(GeOnDT.version) version.textContent = 'GeOnDT for JS SDK ' + GeOnDT.version;
        else version.hidden = true;
    }
    const directoryInput = find('[data-lv-directory-input]');
    const viewer = context.elements.viewer || root.closest('.example-app') || root;
    const items = find('[data-lv-items]'), records = find('[data-lv-records]'), formats = find('[data-lv-formats]');
    const formatGuide = find('[data-lv-format-guide]'), guideTitle = find('[data-lv-guide-title]');
    const form = find('[data-lv-create-form]'), type = find('[data-lv-type]'), crs = find('[data-lv-crs]');
    const errorBox = find('[data-lv-error]'), errorMessage = find('[data-lv-error-content]');
    const modelChoice = find('[data-lv-model-dialog]'), modelChoices = find('[data-lv-model-choices]');
    let modelChoiceSignature = '', modelChoiceReturnFocus;
    const statusMessage = find('[data-lv-status]'), statusBar = find('[data-lv-status-bar]');
    let statusTimer, statusRevision, statusExpired = false, statusTemporary = false, statusBusy = false;
    const objectSelect = find('[data-lv-object-select]'), objectInfoTab = find('[data-lv-mobile="guide"]');
    let objectSelectionEnabled = true, pickedInfoSignature = '';
    const fieldHeight = find('[data-lv-field-height]'), fieldFloor = find('[data-lv-field-floor]');
    const outputDialog = find('[data-lv-output-dialog]'), outputForm = find('[data-lv-output-form]');
    const outputType = find('[data-lv-output-type]'), outputError = find('[data-lv-output-error]');
    const outputCrs = find('[data-lv-output-crs]'), outputHeight = find('[data-lv-output-height]'), outputFloor = find('[data-lv-output-floor]');
    const outputStep = find('[data-lv-output-step]'), outputCancel = find('[data-lv-output-cancel]');
    let displayedOutput, outputReturnFocus;
    const pbfSettings = find('[data-lv-pbf-settings]'), pbfMetadata = find('[data-lv-pbf-metadata]');
    const pbfMode = find('[data-lv-pbf-display-mode]'), pbfMin = find('[data-lv-pbf-min-level]'), pbfMax = find('[data-lv-pbf-max-level]');
    const meshList = find('[data-lv-meshes]'), materialSelect = find('[data-lv-material]');
    const stage = find('[data-lv-stage]'), displaced = [], previousLayout = viewer.getAttribute('data-lv-layout');
    const elevation = find('[data-lv-elevation]'), elevationValue = find('[data-lv-elevation-value]');
    const heightFeedback = find('[data-lv-height-loading]'), heightFeedbackHome = heightFeedback.parentElement;
    const heightHint = elevationValue.textContent, meters = new Intl.NumberFormat('ko-KR', {maximumFractionDigits: 1});
    let heightRecordId = '', heightPointer, heightTimer;
    let resizeFrame;
    const panelOpen = {files: true, guide: true};
    let localError = '', mobilePanel = 'map', compact = false, dragDepth = 0;
    let itemSignature = '', recordSignature = '', formatSignature = '', guideSignature = '', listSignature = '';
    const collapsedFileDetails = new Set();
    let meshSignature = '', fileSignature = '', materialSignature = '', textureSignature = '', inspectionKey = '', formatOnly = false;
    let treeParentId = null, treeSelectedId = '';
    const axisWidget = find('[data-lv-axis-widget]'), axisEntries = [];
    const axisControl = example.getCameraControls(), axisRotation = new GeOnDT.THREE.Quaternion(), axisVector = new GeOnDT.THREE.Vector3();
    const axisDragThreshold = 3, axisRadiansPerPixel = Math.PI / 360;
    let axisDrag, suppressAxisClick = false;
    const mouseGuide = find('[data-lv-mouse-guide]'), guideRotation = new GeOnDT.THREE.Quaternion();
    const cameraPreset = find('[data-lv-camera-preset]'), wheelZoom = find('[data-lv-wheel-zoom-speed]');
    cameraPreset.addEventListener('change', () => example.setCameraPreset(cameraPreset.value), {signal});
    wheelZoom.addEventListener('input', () => example.setWheelZoomSpeed(wheelZoom.valueAsNumber), {signal});
    let guideInteraction = false, guideInput = false, guideDistance = 0, guideZoom = 1;
    /** @returns {void} 사용자 조작 시작 자세를 기록하여 자동 회전·프로그램 이동과 구분합니다. */
    function startGuideInteraction(){
        const camera = context.app.getCamera?.();
        guideInteraction = Boolean(mouseGuide.open && axisControl && camera);
        if(!guideInteraction) return;
        guideRotation.copy(camera.quaternion); guideDistance = axisControl.getFocalDistance(); guideZoom = camera.zoom;
    }
    /** @returns {void} 실제 회전·줌이 발생한 사용자 조작에서만 안내를 접습니다. */
    function foldGuideAfterInteraction(){
        if(!guideInteraction || !guideInput || !mouseGuide.open || signal.aborted) return;
        const camera = context.app.getCamera();
        if(camera.quaternion.angleTo(guideRotation) > 1e-6
            || Math.abs(axisControl.getFocalDistance() - guideDistance) > Math.max(guideDistance, 1) * 1e-8
            || camera.zoom !== guideZoom) mouseGuide.open = false;
    }
    /** @returns {void} 조작 종료 뒤 관성과 자동 이동은 안내 접기 대상으로 보지 않습니다. */
    function endGuideInteraction(){guideInteraction = guideInput = false;}
    axisControl?.addEventListener('start', startGuideInteraction);
    axisControl?.addEventListener('change', foldGuideAfterInteraction);
    axisControl?.addEventListener('end', endGuideInteraction);
    // 누르기만 한 동안에는 이전 조작의 관성으로 안내가 접히지 않도록 실제 입력을 따로 확인합니다.
    viewer.addEventListener('pointerdown', () => {guideInput = false;}, {capture: true, signal});
    document.addEventListener('pointermove', event => {
        if(!guideInteraction) return;
        const button = event.buttons & 1 ? 'LEFT' : event.buttons & 2 ? 'RIGHT' : event.buttons & 4 ? 'MIDDLE' : '';
        const rotates = button === 'RIGHT' || button === 'LEFT' && (event.ctrlKey || event.metaKey);
        if(event.pointerType === 'touch' || rotates) guideInput = true;
    }, {capture: true, signal});
    viewer.addEventListener('wheel', event => {
        if(event.target.closest('#map')) guideInput = true;
    }, {capture: true, signal});
    const zoomButtons = '[data-map-action="zoom-in"], [data-map-action="zoom-out"]';
    let zoomPress;
    viewer.addEventListener('pointerdown', event => {
        if(event.button !== 0 || zoomPress || !event.target.closest(zoomButtons)) return;
        zoomPress = {id: event.pointerId, type: event.pointerType};
        example.setZoomButtonPressed(true);
    }, {capture: true, signal});
    function releaseZoomButton(){
        if(!zoomPress) return;
        zoomPress = undefined;
        example.setZoomButtonPressed(false);
    }
    for(const type of ['pointerup', 'pointercancel']) window.addEventListener(type, event => {
        if(event.pointerId === zoomPress?.id) releaseZoomButton();
    }, {capture: true, signal});
    window.addEventListener('mouseup', event => {
        if(event.button === 0 && zoomPress?.type === 'mouse') releaseZoomButton();
    }, {capture: true, signal});
    window.addEventListener('blur', releaseZoomButton, {signal});
    // 공통 버튼이 카메라를 갱신하기 전에 자동 회전을 멈추고 안내 기준을 기록합니다.
    viewer.addEventListener('click', event => {
        if(!event.target.closest(zoomButtons)) return;
        example.setZoomButtonPressed(Boolean(zoomPress));
        guideInput = true; startGuideInteraction();
    }, {capture: true, signal});
    window.addEventListener('click', event => {
        if(event.target.closest(zoomButtons)) endGuideInteraction();
    }, {signal});
    let geometrySignature = '', geometryAttribute = 'position', geometryStart = 0, geometryMeshId = '';
    let texturePick, modelDown, lastModelPick = '', dismissedError = '', lastInspectedRecordId = '';
    let textureDrag, textureTimer, textureSearching = false;
    const textureSearchInterval = 32, modelClickTolerance = 4;
    const modelIndicator = find('[data-lv-model-indicator]'), indicatorPosition = new GeOnDT.THREE.Vector3();
    let indicatorFrame;
    /** @returns {void} 현재 그려진 마커를 카메라로 투영해 회전·줌·애니메이션 중에도 라벨을 정점에 붙입니다. */
    function positionIndicator(){
        indicatorFrame = undefined;
        if(signal.aborted || !lastModelPick || find('[data-lv-info-tab="geometry"]').getAttribute('aria-selected') !== 'true'){
            modelIndicator.hidden = true; return;
        }
        modelIndicator.hidden = !example.projectVertex(indicatorPosition);
        if(!modelIndicator.hidden){
            modelIndicator.style.setProperty('--probe-x', (indicatorPosition.x + 1) * 50 + '%');
            modelIndicator.style.setProperty('--probe-y', (1 - indicatorPosition.y) * 50 + '%');
        }
        indicatorFrame = requestAnimationFrame(positionIndicator);
    }
    for(const [index, axis] of ['x', 'y', 'z'].entries()) {
        for(const sign of [1, -1]) {
            const line = document.createElementNS(find('.lv-stage-upload').namespaceURI, 'line');
            line.dataset.axis = axis; line.dataset.negative = String(sign < 0); line.setAttribute('x1', '56'); line.setAttribute('y1', '56'); find('[data-lv-axis-lines]').append(line);
            const button = element('button', 'lv-axis-end'); button.type = 'button'; button.dataset.lvAxis = sign > 0 ? axis : '-' + axis;
            button.append(element('span', 'lv-axis-label', (sign < 0 ? '−' : '') + axis.toUpperCase()));
            button.dataset.axis = axis; button.dataset.negative = String(sign < 0); button.title = (sign > 0 ? '+' : '−') + axis.toUpperCase() + '축에서 보기'; button.setAttribute('aria-label', button.title);
            axisWidget.append(button); axisEntries.push({index, sign, button, line});
        }
    }
    const pivot = document.createElementNS(find('.lv-stage-upload').namespaceURI, 'circle');
    pivot.classList.add('lv-axis-pivot'); pivot.setAttribute('cx', '56'); pivot.setAttribute('cy', '56'); pivot.setAttribute('r', '3'); find('[data-lv-axis-lines]').append(pivot);
    /** @returns {void} 현재 카메라의 역회전으로 월드 축의 화면 방향을 갱신합니다. */
    function updateAxis(){
        const camera = context.app.getCamera?.(); if(!camera || signal.aborted) return;
        axisRotation.copy(camera.quaternion).invert();
        for(const entry of axisEntries) {
            axisVector.set(0, 0, 0).setComponent(entry.index, entry.sign).applyQuaternion(axisRotation);
            const x = 56 + axisVector.x * 40, y = 56 - axisVector.y * 40;
            entry.button.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%)';
            entry.button.style.zIndex = axisVector.z >= 0 ? '3' : '2'; entry.button.dataset.front = String(axisVector.z >= 0);
            entry.button.style.setProperty('--axis-depth-scale', String(.88 + (axisVector.z + 1) * .06));
            entry.button.style.setProperty('--axis-depth-opacity', String(.62 + (axisVector.z + 1) * .19));
            entry.button.setAttribute('aria-pressed', String(axisVector.z > .995));
            entry.line.setAttribute('x2', String(x)); entry.line.setAttribute('y2', String(y));
        }
    }
    axisControl?.addEventListener('change', updateAxis);
    axisWidget.setAttribute('aria-description', '지도와 실내 모드에서 축을 누르면 해당 방향에서 보고, 빈 영역을 드래그하면 모델 중심을 기준으로 회전합니다.');
    axisWidget.addEventListener('pointerdown', event => {
        if (event.button !== 0 || axisWidget.dataset.lvAxisInteractive === 'false' || workbench.getAttribute('aria-busy') === 'true' || !axisControl) return;
        event.preventDefault(); event.stopPropagation(); suppressAxisClick = false;
        axisDrag = {id: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
        axisControl.dispatchEvent({type: 'start', event});
    }, {signal});
    axisWidget.addEventListener('pointermove', event => {
        if (!axisDrag || event.pointerId !== axisDrag.id) return;
        const dx = event.clientX - axisDrag.x, dy = event.clientY - axisDrag.y;
        if (!axisDrag.moved && Math.hypot(dx, dy) < axisDragThreshold) return;
        event.preventDefault(); event.stopPropagation();
        if (!axisDrag.moved) axisWidget.setPointerCapture(event.pointerId);
        axisDrag.moved = true; axisDrag.x = event.clientX; axisDrag.y = event.clientY;
        axisWidget.dataset.dragging = 'true';
        example.rotateView(dx * axisRadiansPerPixel, dy * axisRadiansPerPixel);
    }, {signal});
    /**
     * 위젯 밖에서 놓거나 취소해도 회전 조작 상태를 해제합니다.
     * @param {PointerEvent} [event] 조작을 끝낸 포인터
     * @returns {void}
     */
    function endAxisDrag(event) {
        if (!axisDrag || event && event.pointerId !== axisDrag.id) return;
        const drag = axisDrag; axisDrag = undefined; suppressAxisClick = drag.moved;
        delete axisWidget.dataset.dragging;
        if (axisWidget.hasPointerCapture(drag.id)) axisWidget.releasePointerCapture(drag.id);
        axisControl.dispatchEvent({type: 'end', event});
    }
    window.addEventListener('pointerup', endAxisDrag, {signal});
    window.addEventListener('pointercancel', endAxisDrag, {signal});
    axisWidget.addEventListener('lostpointercapture', endAxisDrag, {signal});
    axisWidget.addEventListener('click', event => {
        if (suppressAxisClick && event.detail > 0) {event.preventDefault(); event.stopPropagation(); suppressAxisClick = false;}
    }, {capture: true, signal});

    /**
     * 실제 엔진 컨테이너와 공통 도구의 연결을 유지하며 배치 위치만 바꿉니다.
     * @param {HTMLElement | null} node 이동할 기존 요소
     * @param {HTMLElement} target 새 배치 영역
     * @returns {void}
     */
    function relocate(node, target) {
        if (!node || !target || node.contains(target)) return;
        const marker = document.createComment('3D 뷰어 종료 시 원래 위치로 복원합니다.');
        node.replaceWith(marker); target.append(node); displaced.push({node, marker});
    }

    /**
     * 레이아웃 변화가 완료된 뒤 공개 API로 실제 중앙 화면의 크기를 반영합니다.
     * @returns {void}
     */
    function resizeScene() {
        if (resizeFrame !== undefined) cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            resizeFrame = undefined;
            if (!signal.aborted && context.app?.resize && !context.app.isDisposed?.()) context.app.resize();
        });
    }

    viewer.setAttribute('data-lv-layout', 'workbench');
    const dock = find('[data-lv-shell-actions]'), dockMap = find('[data-lv-map-actions]');
    const more = find('[data-lv-more]'), morePanel = find('[data-lv-more-panel]');
    const moreSummary = more.querySelector('summary');
    const shadingControl = morePanel.querySelector('.lv-shading-control');
    const usageRail = viewer.querySelector(':scope > .example-rail');
    const editorButton = viewer.querySelector(':scope > .editor-mode-toggle');
    const panelButtons = Array.from(dock.querySelectorAll('[data-lv-toggle-panel]'));
    relocate(viewer.querySelector(':scope > .example-brand'), find('[data-lv-shell-brand]'));
    relocate(viewer.querySelector(':scope > .example-title'), find('[data-lv-shell-brand]'));
    relocate(viewer.querySelector('#map-wrapper'), stage);
    relocate(viewer.querySelector(':scope > [data-common-ui-tools]'), dockMap);
    relocate(dockMap.querySelector('[data-common-toast-stack]'), stage);
    relocate(viewer.querySelector(':scope > [data-common-ui-status]'), stage);
    const mapTools = dockMap.querySelector('.map-tools') || dockMap;
    const favorite = mapTools.querySelector('[data-example-favorite]');
    const apiHelp = mapTools.querySelector('[data-api-help-toggle]');
    relocate(objectSelect, mapTools);
    mapTools.querySelector('[data-map-action="zoom-in"]')?.before(objectSelect);
    relocate(apiHelp, mapTools);
    relocate(more, mapTools);
    relocate(usageRail, morePanel);
    for(const button of panelButtons) relocate(button, morePanel);
    relocate(favorite, morePanel);
    relocate(editorButton, morePanel);
    const cleanupEnvironment = initializeEnvironment(context, example);
    const environmentTools = dockMap.querySelector('.lv-environment-tools');
    if(environmentTools) shadingControl.after(environmentTools);
    const addedToolLabels = [[favorite, '즐겨찾기'], [environmentTools?.querySelector('[data-lv-environment-toggle]'), '환경설정']]
        .filter(([button]) => button).map(([button, label]) => {
            const caption = element('span', '', label);
            caption.dataset.lvMoreLabel = ''; caption.setAttribute('aria-hidden', 'true'); button.append(caption);
            return caption;
        });
    let dockCompact;

    /** @returns {void} 화면 폭이 바뀔 때만 원래 버튼들을 더보기와 상단 사이에서 배치합니다. */
    function renderDockLayout(){
        if(dockCompact === compact) return;
        const focused = document.activeElement;
        if(dockCompact !== undefined) more.open = false;
        dockCompact = compact;
        if(compact){
            shadingControl.after(...[...panelButtons, environmentTools, usageRail].filter(Boolean));
        }else{
            dockMap.before(...panelButtons);
            if(usageRail) more.before(usageRail);
        }
        if(dock.contains(focused) && focused !== document.activeElement){
            (morePanel.contains(focused) && !more.open ? moreSummary : focused).focus({preventScroll: true});
        }
    }

    more.addEventListener('toggle', () => {
        if(!more.open && environmentTools?.querySelector('[data-lv-environment-toggle][aria-expanded="true"]')){
            environmentTools.querySelector('[data-lv-environment-close]')?.click();
        }
    }, {signal});
    morePanel.addEventListener('click', event => {
        if(event.target.closest('[data-panel-target], [data-open-editor], [data-lv-toggle-panel]')){
            more.open = false;
            moreSummary.focus({preventScroll: true});
        }
    }, {signal});
    document.addEventListener('pointerdown', event => {
        if(more.open && !more.contains(event.target)) more.open = false;
    }, {signal});
    document.addEventListener('keydown', event => {
        if(event.key !== 'Escape' || event.defaultPrevented || !more.open) return;
        event.preventDefault(); more.open = false; moreSummary.focus({preventScroll: true});
    }, {signal});

    /**
     * 파일명과 가이드 내용을 마크업으로 해석하지 않고 표시합니다.
     * @param {string} tag 요소 이름
     * @param {string} className 표시 클래스
     * @param {unknown} text 표시할 값
     * @returns {HTMLElement} 생성한 요소
     */
    function element(tag, className = '', text = '') {
        const node = document.createElement(tag); node.className = className;
        node.textContent = String(text ?? ''); return node;
    }

    /**
     * 조작 실패를 현재 화면에 표시하고 종료된 UI의 응답은 무시합니다.
     * @param {() => unknown} action 실행할 뷰어 동작
     * @param {boolean} [refreshOnSuccess=true] 성공 시 별도로 화면을 갱신할지 여부
     * @returns {Promise<void>} 동작과 상태 표시의 완료
     */
    async function run(action, refreshOnSuccess = true) {
        localError = '';
        try {await action(); if(!refreshOnSuccess) return;}
        catch (cause) {if (!signal.aborted && cause?.name !== 'AbortError') localError = cause instanceof Error ? cause.message : String(cause);}
        if (!signal.aborted) render();
    }

    /**
     * 복수 모델의 원본 파일 경로를 비교한 뒤 하나만 열도록 선택 창을 관리합니다.
     * @param {object} state 현재 뷰어 상태
     * @returns {void}
     */
    function renderModelChoice(state) {
        if(!state.modelSelectionRequired){
            if(modelChoice.open){
                modelChoice.close();
                const previous = modelChoiceReturnFocus;
                modelChoiceReturnFocus = undefined;
                const target = previous instanceof HTMLElement && previous.isConnected
                    && !previous.matches(':disabled') && previous.getClientRects().length ? previous : moreSummary;
                target.focus({preventScroll: true});
            }
            return;
        }
        const choices = state.modelChoices || [], signature = JSON.stringify(choices.map(item => [item.key, item.path, item.label, item.error, item.warnings]));
        if(signature !== modelChoiceSignature){
            modelChoiceSignature = signature;
            find('[data-lv-model-choice-count]').textContent = '모델 파일 ' + choices.length + '개';
            modelChoices.replaceChildren(...choices.map(item => {
                const path = item.path || item.label || '', name = path.split(/[\\/]/).pop();
                const extension = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toUpperCase() : '모델';
                const row = element('li'), button = element('button', 'lv-model-choice-option');
                button.type = 'button'; button.dataset.lvChooseModel = item.key; button.disabled = Boolean(item.error);
                button.title = path;
                button.append(element('span', 'lv-model-choice-type', extension), element('span', 'lv-model-choice-name', name), element('span', 'lv-model-choice-path', path));
                for(const warning of [...(item.error ? [item.error] : []), ...(item.warnings || [])]) button.append(element('span', 'lv-model-choice-warning', warning));
                row.append(button); return row;
            }));
        }
        if(!modelChoice.open){
            modelChoiceReturnFocus = document.activeElement;
            more.open = false;
            modelChoice.showModal();
        }
    }

    modelChoice.addEventListener('cancel', event => {
        event.preventDefault(); void run(() => example.cancel());
    }, {signal});

    /** @returns {void} 선택한 생성 방식에 필요한 입력만 표시합니다. */
    function renderOutputFields(){
        const rules = example.getInputRules(displayedOutput.item, {type: outputType.value});
        outputCrs.closest('label').hidden = !rules.requiresSourceCRS;
        outputCrs.required = rules.requiresSourceCRS;
        find('[data-lv-output-shape-fields]').hidden = !rules.supportsBuildingFields;
        pbfMode.closest('label').hidden = outputType.value !== 'VectorPBF';
        find('[data-lv-pbf-display-note]').textContent = outputType.value === 'VectorPBF' && pbfMode.value === 'light'
            ? '경량 미리보기는 일부 도형을 생략할 수 있습니다. 입력한 지도 타일 레벨의 범위에서 표시합니다.'
            : '입력한 지도 타일 레벨의 범위에서 표시합니다.';
    }

    /** @returns {object} 현재 파일의 생성 입력 */
    function readOutputInput(){
        return {type: outputType.value, sourceCRS: outputCrs.value, fieldHeight: outputHeight.value, fieldFloor: outputFloor.value,
            ...(displayedOutput.item.pbfSetup && {displayMode: pbfMode.value, minLevel: pbfMin.value, maxLevel: pbfMax.value})};
    }

    /** @param {{item:object,options:object}} entry 표시할 파일과 입력 */
    function renderOutputItem({item, options}){
        const pbf = item.pbfSetup;
        find('[data-lv-output-heading]').textContent = pbf ? 'PBF 불러오기' : '생성 방식 선택';
        find('[data-lv-output-source]').textContent = item.path || item.label;
        outputType.replaceChildren(...item.candidates.map(candidate => new Option(candidate.label, candidate.type)));
        outputType.value = options.type;
        outputCrs.value = options.sourceCRS || '';
        outputHeight.value = options.fieldHeight || '';
        outputFloor.value = options.fieldFloor || '';
        pbfSettings.hidden = pbfMetadata.hidden = !pbf;
        if(pbf){
            const bounds = item.options?.geoExtent, metadata = item.data || {};
            const rows = [['데이터 이름', metadata.name || item.label],
                ['원본 타일 레벨', pbf.sourceMin === undefined && pbf.sourceMax === undefined ? '미기재'
                    : `${pbf.sourceMin ?? '미기재'}–${pbf.sourceMax ?? '미기재'}`]];
            if(bounds) rows.push(['원본 범위 (경도·위도)', bounds.map(value => Number(value).toFixed(4)).join(', ')]);
            if(metadata.vector_layers?.length) rows.push(['벡터 레이어', `${metadata.vector_layers.length}개`]);
            pbfMetadata.replaceChildren(...rows.flatMap(([label, value]) => [element('dt', '', label), element('dd', '', value)]));
            pbfMode.value = options.displayMode;
            for(const [field, value] of [[pbfMin, options.minLevel], [pbfMax, options.maxLevel]]){
                field.min = String(pbf.min); field.max = String(pbf.max); field.value = String(value);
            }
        }
        pbfMin.required = pbfMax.required = Boolean(pbf);
        pbfMin.disabled = pbfMax.disabled = !pbf;
        outputError.hidden = true;
        renderOutputFields();
    }

    /** @param {string} message 현재 파일의 설정 또는 생성 오류 */
    function showOutputError(message){
        outputError.textContent = message;
        outputError.hidden = false;
        outputError.focus();
    }

    /** @param {object} [setup] 중앙 설정 창에서 보여줄 파일과 기존 설정 @param {boolean} [busy=false] 파일 처리 중인지 여부 */
    function renderOutputDialog(setup, busy = false){
        if(!setup){
            if(outputDialog.open) outputDialog.close();
            if(!displayedOutput || (busy && displayedOutput.sequence)) return;
            displayedOutput = undefined;
            const previous = outputReturnFocus;
            outputReturnFocus = undefined;
            const focus = previous instanceof HTMLElement && previous.isConnected && previous.tabIndex >= 0
                && !previous.matches(':disabled') && previous.getClientRects().length ? previous : moreSummary;
            focus.focus({preventScroll: true});
            return;
        }
        const {item, sequence} = setup;
        if(outputDialog.open && displayedOutput?.item.key === item.key
            && displayedOutput.item.files?.entry === item.files?.entry && displayedOutput.error === setup.error
            && displayedOutput.sequence?.current === sequence?.current && displayedOutput.sequence?.total === sequence?.total) return;
        displayedOutput = setup;
        outputStep.hidden = !sequence;
        outputStep.textContent = sequence ? sequence.current + ' / ' + sequence.total : '';
        outputCancel.textContent = sequence ? '남은 파일 취소' : '취소';
        renderOutputItem(setup);
        const opening = !outputDialog.open;
        if(opening){
            outputReturnFocus ??= document.activeElement;
            more.open = false;
            outputDialog.showModal();
        }
        if(setup.error) showOutputError(setup.error);
        else if(opening) outputType.focus();
    }

    outputDialog.addEventListener('keydown', event => event.stopPropagation(), {signal});
    outputDialog.addEventListener('cancel', event => {
        event.preventDefault(); example.dismissOutputSetup();
    }, {signal});
    outputForm.addEventListener('input', () => {outputError.hidden = true;}, {signal});
    outputType.addEventListener('change', renderOutputFields, {signal});
    pbfMode.addEventListener('change', renderOutputFields, {signal});
    outputForm.addEventListener('submit', async event => {
        event.preventDefault();
        if(!displayedOutput || !outputDialog.open) return;
        const submitted = displayedOutput;
        try {
            localError = '';
            await example.createConfiguredPreview(readOutputInput());
            const state = example.getState();
            if(!signal.aborted && compact && !outputDialog.open && !state.outputDialog && !state.error){
                mobilePanel = 'map'; renderLayout(); resizeScene();
            }
        } catch(cause){
            if(signal.aborted || !outputDialog.open || displayedOutput !== submitted) return;
            showOutputError(cause instanceof Error ? cause.message : String(cause));
        }
    }, {signal});

    /** @param {string} action 검사 동작 @param {...unknown} args 동작 인수 @returns {Promise<void>} 조작을 완료하고 구독으로 변경을 받습니다. */
    function runInspection(action, ...args) {return run(() => example.inspect(action, ...args), false);}

    /**
     * 기본 샘플 또는 이미 불러온 데이터를 목록에서 선택해 단독 표시합니다.
     * @param {string} value 선택한 목록 값
     * @returns {Promise<void>} 표시 전환과 중심 이동 완료
     */
    async function viewSelected(value) {
        if (!value) return;
        clearTexturePick();
        if (value.startsWith('record:')) await example.view(value.slice(7));
        else await example.loadSample(value);
        if (compact && example.getState().selectedRecordId) mobilePanel = 'map';
    }

    /**
     * 드래그 안내를 닫고 현재 데이터 상태에 맞는 초기 안내를 복원합니다.
     * @returns {void}
     */
    function resetDrop() {
        dragDepth = 0; find('[data-lv-drop-overlay]').hidden = true;
        if (!signal.aborted) render();
    }

    /**
     * 목록 갱신 뒤에도 사용자가 조작하던 버튼의 키보드 초점을 보존합니다.
     * @param {HTMLElement} container 목록 영역
     * @param {Array<HTMLElement>} children 갱신할 항목
     * @returns {void}
     */
    function replaceList(container, children) {
        const active = document.activeElement;
        const focusKey = container.contains(active) ? active?.dataset.lvFocus : undefined;
        container.replaceChildren(...children);
        if (focusKey) Array.from(container.querySelectorAll('[data-lv-focus]'))
            .find(node => node.dataset.lvFocus === focusKey)?.focus({preventScroll: true});
    }

    /**
     * 탭의 선택 상태와 연결된 내용의 접근성을 함께 갱신합니다.
     * @param {'input'|'info'} group 탭 묶음
     * @param {string} value 선택할 탭
     * @returns {void}
     */
    function selectTab(group, value) {
        if(group === 'info') {
            const clearTexture = texturePick && value !== 'materials';
            if (clearTexture) {texturePick = undefined; renderTexturePick();}
            void example.inspect(clearTexture ? 'clearGeometryHighlight' : 'clearGeometryPreview').catch(() => {});
        }
        root.querySelectorAll(`[data-lv-${group}-tab]`).forEach(button => {
            const selected = !button.hidden && button.dataset[group === 'input' ? 'lvInputTab' : 'lvInfoTab'] === value;
            button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1;
            document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
        });
    }

    /**
     * 좁은 미리보기에서도 공통 지도 도구를 남기고 한 작업 영역만 표시합니다.
     * @returns {void}
     */
    function renderLayout() {
        compact = workbench.getBoundingClientRect().width <= 1000;
        statusBar.hidden = statusTemporary ? statusExpired : !statusBusy && compact;
        const codePanel = compact && window.innerWidth > 760 && document.body.classList.contains('example-editor-open');
        workbench.dataset.lvCompact = String(compact);
        workbench.dataset.lvCodePanel = String(codePanel);
        renderDockLayout();
        const filesVisible = compact ? mobilePanel === 'files' : panelOpen.files;
        const guideVisible = compact ? mobilePanel === 'guide' : panelOpen.guide;
        workbench.dataset.lvFilesOpen = String(filesVisible);
        workbench.dataset.lvGuideOpen = String(guideVisible);
        find('[data-lv-mobile-tabs]').hidden = !compact || codePanel;
        root.querySelectorAll('[data-lv-close-panel]').forEach(button => {button.hidden = !codePanel;});
        find('#lv-files-panel').hidden = !filesVisible;
        find('#lv-guide-panel').hidden = !guideVisible;
        stage.hidden = false;
        // 좁은 화면에서 지도 카드가 가려져도 같은 진행·취소 컨트롤을 열린 패널에서 제공합니다.
        const heightHost = compact && mobilePanel !== 'map' ? find('#lv-' + mobilePanel + '-panel > header') : heightFeedbackHome;
        if(heightFeedback.parentElement !== heightHost) heightHost.append(heightFeedback);
        panelButtons.forEach(button => {
            const files = button.dataset.lvTogglePanel === 'files', expanded = files ? filesVisible : guideVisible;
            button.setAttribute('aria-expanded', String(expanded));
            button.title = (files ? '파일 목록 ' : '데이터 정보 ') + (expanded ? '숨기기' : '보이기');
        });
        root.querySelectorAll('[data-lv-mobile]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lvMobile === mobilePanel)));
        axisWidget.hidden = compact && mobilePanel !== 'map';
        workbench.dataset.lvInfoOpen = String(guideVisible); updateAxis();
    }

    /**
     * 파일·레이어 목록에서 사용할 선택 버튼을 만듭니다.
     * @param {string} title 항목 이름
     * @param {string} detail 보조 설명
     * @param {string} action 선택 동작의 속성명
     * @param {string} key 항목 식별자
     * @param {boolean} selected 현재 선택 여부
     * @returns {HTMLButtonElement} 선택 버튼
     */
    function rowButton(title, detail, action, key, selected) {
        const button = element('button', 'lv-row-select'); button.type = 'button';
        button.dataset[action] = key; button.dataset.lvFocus = action + ':' + key;
        button.setAttribute('aria-pressed', String(selected));
        button.append(element('span', 'lv-row-title', title));
        if(detail) button.append(element('span', 'lv-row-detail', detail));
        return button;
    }

    /** @param {object} item 분석 결과 @returns {string} 선택 가능한 파일과 진단 전용 행을 구분하는 키 */
    function fileRowKey(item){return item.key ? 'item:' + item.key : 'diagnostic:' + item.path;}

    /**
     * @param {HTMLButtonElement} button 파일 카드의 상세 내용 버튼
     * @param {HTMLElement} details 상세 내용 영역
     * @param {boolean} expanded 내용이 펼쳐져 있는지 여부
     * @returns {void} 상세 내용과 버튼 상태를 갱신합니다.
     */
    function setFileDetailsExpanded(button, details, expanded){
        details.hidden = !expanded;
        button.setAttribute('aria-expanded', String(expanded));
        button.title = expanded ? '내용 접기' : '내용 펼치기';
    }

    function renderFileRow(item, selectedKey, busy, index) {
        const path = item.path || item.label || '';
        const name = path.split(/[\\/]/).pop();
        const row = element('li', 'lv-item'), header = element('div', 'lv-file-header');
        if(item.key){
            const button = rowButton(name, name !== path ? path : '', 'lvSelectItem', item.key, item.key === selectedKey);
            button.disabled = busy; header.append(button);
        }else{
            const heading = element('div', 'lv-diagnostic-file');
            heading.append(element('span', 'lv-row-title', name));
            if(name !== path) heading.append(element('span', 'lv-row-detail', path));
            header.append(heading);
        }
        const key = fileRowKey(item), actions = element('div', 'lv-card-actions');
        const remove = element('button', 'lv-button lv-card-icon-button');
        remove.type = 'button';
        remove.dataset.lvRemoveFile = item.key || '';
        remove.dataset.lvFilePath = path;
        remove.dataset.lvFocus = 'remove-file:' + key;
        remove.setAttribute('aria-label', path + ' 삭제');
        remove.title = '삭제';
        remove.disabled = busy;
        remove.append(treeIcon('trash'));
        actions.append(remove);
        header.append(actions);
        row.append(header);

        const diagnostics = item.diagnostics || [];
        if(!diagnostics.length && item.creationStatus !== 'ready') return row;
        const details = element('div');
        details.id = 'lv-file-details-' + index;
        const toggle = element('button', 'lv-button lv-card-icon-button');
        toggle.type = 'button';
        toggle.dataset.lvToggleFileDetails = key;
        toggle.dataset.lvFocus = 'toggle-file-details:' + key;
        toggle.setAttribute('aria-controls', details.id);
        toggle.setAttribute('aria-label', path + ' 상세 내용');
        toggle.append(treeIcon('chevron'));
        setFileDetailsExpanded(toggle, details, !collapsedFileDetails.has(key));
        actions.prepend(toggle);
        row.append(details);

        if(!diagnostics.length) details.append(element('p', 'lv-diagnostic-file lv-row-detail', '미리보기 가능'));
        for(const issue of diagnostics){
            const block = element('dl', 'lv-file-diagnostic');
            block.dataset.lvDiagnostic = issue.kind;
            block.dataset.lvSeverity = issue.severity || (issue.kind === 'file-warning' ? 'warning' : 'error');
            for(const [label, value] of [['판정', issue.label], ['원인', issue.reason], ['조치', issue.action]]){
                block.append(element('dt', '', label), element('dd', '', value));
            }
            details.append(block);
        }
        return row;
    }

    /**
     * 확인하지 못한 값을 0으로 오인하지 않도록 수치를 표시합니다.
     * @param {unknown} value 원본 수치
     * @returns {string} 표시할 수치 또는 확인 불가 안내
     */
    function number(value) {
        return typeof value === 'number' && Number.isFinite(value) ? value.toLocaleString('ko-KR', {maximumFractionDigits: 4}) : '확인 불가';
    }

    /**
     * 선택한 원본 파일의 실제 바이트 수를 읽기 쉬운 단위로 표시합니다.
     * @param {number} value 파일 바이트 수
     * @returns {string} 용량 표시
     */
    function bytes(value) {
        if (!Number.isFinite(value) || value < 0) return '확인 불가';
        const units = ['B', 'KB', 'MB', 'GB'];
        let index = 0;
        while (value >= 1024 && index < units.length - 1) {value /= 1024; index++;}
        return value.toLocaleString('ko-KR', {maximumFractionDigits: index ? 2 : 0}) + ' ' + units[index];
    }

    /**
     * 실제로 읽은 속성을 정의 목록에 표시합니다.
     * @param {HTMLElement} container 속성 목록
     * @param {Array<[string, string | HTMLElement]>} properties 이름과 값
     * @returns {void}
     */
    function properties(container, properties) {
        container.replaceChildren(...properties.flatMap(([name, value]) => {
            const detail = element('dd');
            detail.append(value ?? '');
            return [element('dt', '', name), detail];
        }));
    }

    /**
     * 한글 라벨과 수치를 구분하여 좌표 성분을 한 줄씩 표시합니다.
     * @param {{x: number, y: number, z?: number}} position 표시할 좌표
     * @param {boolean} geographic 경위도 좌표 여부
     * @returns {HTMLElement} 좌표 표시 요소
     */
    function positionValue({x, y, z}, geographic) {
        const parts = geographic ? [['경도', x.toFixed(6) + '°'], ['위도', y.toFixed(6) + '°']]
            : [['X', number(x)], ['Y', number(y)]];
        if(Number.isFinite(z)) parts.push(geographic ? ['높이', number(z) + ' m'] : ['Z', number(z)]);
        const value = element('div');
        for(const [label, coordinate] of parts){
            const row = element('div', 'lv-position-coordinate');
            row.append(element('span', '', label), ' ', element('span', '', coordinate));
            value.append(row);
        }
        return value;
    }

    /** @param {string} kind 아이콘 종류 @returns {SVGElement} 파일·미리보기·계층 조작에 사용하는 공통 아이콘 */
    function treeIcon(kind) {
        const paths = {group: 'M3 7h7l2 2h9v11H3z M3 7V4h7l2 3', mesh: 'M12 3 3 8v9l9 5 9-5V8z M3 8l9 5 9-5 M12 13v9',
            bounds: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5 M12 6.5 7 9v6l5 2.5 5-2.5V9z M7 9l5 2.5L17 9m-5 2.5v6',
            location: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
            trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v7m4-7v7',
            chevron: 'm9 5 7 7-7 7', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', hidden: 'm3 3 18 18 M3 9l-1 3s4 7 10 7c2 0 4-1 5-2 M8 6c1-1 3-1 4-1 6 0 10 7 10 7l-2 3'};
        const namespace = find('.lv-stage-upload').namespaceURI;
        const icon = document.createElementNS(namespace, 'svg');
        icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
        for (const [key, value] of Object.entries({fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round'})) icon.setAttribute(key, value);
        const path = document.createElementNS(namespace, 'path'); path.setAttribute('d', paths[kind] || paths.mesh); icon.append(path); return icon;
    }

    /**
     * 이름 없는 객체는 같은 부모 아래의 원본 순서로 구분합니다.
     * @param {object} node 계층 항목
     * @param {string} rootLabel 모델 표시 이름
     * @returns {string} 장면 탐색에 표시할 이름
     */
    function sceneNodeLabel(node, rootLabel) {
        if (node.depth === 0 && (node.unnamedOrdinal || node.name?.startsWith('file-preview-'))) return rootLabel || '모델';
        if (!node.unnamedOrdinal) return node.name;
        const kind = node.isMesh ? '메시' : node.type === 'Group' ? '그룹' : node.type === 'Object3D' ? '객체' : node.type;
        return kind + ' ' + node.unnamedOrdinal;
    }

    /**
     * @param {object | undefined} node 선택한 장면 계층 항목
     * @param {string} previewId 뷰어가 부여한 미리보기 식별자
     * @param {string} [rootLabel] 모델 표시 이름
     * @returns {string} 장면의 원본 계층을 보존한 표시 경로
     */
    function sceneNodePath(node, previewId, rootLabel){
        if(!node) return '';
        const path = node.path || sceneNodeLabel(node, rootLabel);
        const modelName = rootLabel || '모델';
        const prefix = previewId + ' / ';
        if(!previewId || !path.startsWith(prefix)) return path === previewId ? modelName : path;
        const sourcePath = path.slice(prefix.length);
        return sourcePath === modelName || sourcePath.startsWith(modelName + ' / ') ? sourcePath : modelName + ' / ' + sourcePath;
    }

    /**
     * 상위 경로와 현재 그룹을 연결하고 직계 자식마다 한 단계 아래의 내용을 미리 보여줍니다.
     * @param {Array<object>} hierarchy 실제 장면 계층
     * @param {object} state 선택과 진행 상태
     * @param {string} rootLabel 최상위 모델 이름
     * @returns {void}
     */
    function renderMeshTree(hierarchy, state, rootLabel) {
        const entries = new Map(hierarchy.map(node => [node.id, node])), children = new Map();
        for (const node of hierarchy) {
            const parent = entries.has(node.parentId) ? node.parentId : '';
            if (!children.has(parent)) children.set(parent, []);
            children.get(parent).push(node);
        }
        const labelOf = node => sceneNodeLabel(node, rootLabel);
        if (treeParentId === null) {
            treeParentId = '';
            const visited = new Set();
            // 내보내기 도구가 덧붙인 단일 그룹들은 건너뛰되 전체 경로에서 다시 열 수 있습니다.
            while (children.get(treeParentId)?.length === 1) {
                const only = children.get(treeParentId)[0];
                if (!children.has(only.id) || visited.has(only.id)) break;
                visited.add(only.id); treeParentId = only.id;
            }
        }
        if (treeParentId && !entries.has(treeParentId)) treeParentId = '';
        const selectedId = state.inspection?.selectedMeshId || '', selected = entries.get(selectedId);
        if (treeSelectedId && treeSelectedId !== selectedId && selected && selectedId !== treeParentId
            && !(children.get(treeParentId) || []).some(node => node.id === selectedId)) {
            treeParentId = entries.has(selected.parentId) ? selected.parentId : '';
        }
        treeSelectedId = selectedId;
        const current = entries.get(treeParentId), visibleNodes = children.get(treeParentId) || [];
        const navigation = find('[data-lv-tree-navigation]'), parentButton = find('[data-lv-tree-parent]');
        navigation.hidden = !hierarchy.length;
        find('[data-lv-tree-heading]').textContent = current ? labelOf(current) : '전체 장면';
        find('[data-lv-tree-heading]').title = sceneNodePath(current, state.selectedRecordId, rootLabel) || '전체 장면';
        find('[data-lv-tree-child-count]').textContent = '하위 ' + number(visibleNodes.length) + '개';
        const parent = entries.get(current?.parentId);
        parentButton.dataset.lvTreeNavigate = parent?.id || '';
        parentButton.hidden = !parent;
        parentButton.textContent = parent ? labelOf(parent) : '';
        parentButton.title = parent ? '상위 그룹으로 이동 (' + labelOf(parent) + ')' : '';
        parentButton.disabled = Boolean(state.busy) || !current;
        find('[data-lv-tree-home]').disabled = Boolean(state.busy) || !current;
        const path = [], visited = new Set();
        for (let node = current; node && !visited.has(node.id); node = entries.get(node.parentId)) {visited.add(node.id); path.unshift(node);}
        const pathToggle = find('[data-lv-tree-path-toggle]'), trail = find('[data-lv-tree-breadcrumb]');
        pathToggle.hidden = path.length < 3;
        pathToggle.disabled = Boolean(state.busy);
        if (pathToggle.hidden) pathToggle.setAttribute('aria-expanded', 'false');
        trail.hidden = pathToggle.getAttribute('aria-expanded') !== 'true';
        const breadcrumbs = [{id: '', label: '장면 처음'}, ...path.map(node => ({id: node.id, label: labelOf(node)}))];
        replaceList(find('[data-lv-tree-breadcrumb]'), breadcrumbs.map(node => {
            const button = element('button', 'lv-tree-crumb', node.label); button.type = 'button';
            button.dataset.lvTreeNavigate = node.id; button.dataset.lvFocus = 'treePath:' + node.id;
            button.disabled = Boolean(state.busy) || node.id === treeParentId; button.title = node.label;
            if (node.id === treeParentId) button.setAttribute('aria-current', 'location');
            return button;
        }));
        replaceList(meshList, visibleNodes.map(node => {
            const row = element('li', 'lv-tree-node'); row.dataset.lvNodeId = node.id; row.dataset.lvParentId = entries.has(node.parentId) ? node.parentId : '';
            const line = element('div', 'lv-tree-row'), descendants = children.get(node.id) || [], nested = descendants.length > 0, label = labelOf(node);
            line.dataset.selected = String(node.id === selectedId); line.dataset.visible = String(node.effectiveVisible !== false);
            const select = element('button', 'lv-tree-select'); select.type = 'button'; select.dataset.lvSelectMesh = node.id;
            select.dataset.lvFocus = 'lvSelectMesh:' + node.id; select.disabled = Boolean(state.busy); select.title = sceneNodePath(node, state.selectedRecordId, rootLabel);
            select.setAttribute('aria-pressed', String(node.id === selectedId));
            select.setAttribute('aria-label', label + ' 선택');
            select.setAttribute('aria-description', nested ? '하위 항목 ' + number(descendants.length) + '개' : node.isMesh ? '메시' : '장면 객체');
            const caption = element('span', 'lv-tree-caption');
            caption.append(element('span', 'lv-tree-name', label));
            if (nested) {
                const preview = descendants.slice(0, 2).map(labelOf).join(', ');
                caption.append(element('small', 'lv-tree-preview', preview + (descendants.length > 2 ? ' 외 ' + number(descendants.length - 2) + '개' : '')));
            }
            select.append(treeIcon(node.isMesh ? 'mesh' : 'group'), caption);
            const visible = element('button', 'lv-tree-visibility'); visible.type = 'button'; visible.dataset.lvMeshAction = 'visible'; visible.dataset.lvMeshId = node.id;
            visible.dataset.lvFocus = 'visible:' + node.id; visible.disabled = Boolean(state.busy);
            visible.setAttribute('aria-pressed', String(node.visible !== false)); visible.title = label + (node.visible === false ? ' 표시하기' : ' 숨기기'); visible.setAttribute('aria-label', visible.title);
            visible.append(treeIcon(node.visible === false ? 'hidden' : 'eye'));
            const open = element('button', 'lv-tree-open'); open.type = 'button'; open.dataset.lvTreeOpen = node.id;
            open.dataset.lvFocus = 'treeOpen:' + node.id; open.disabled = Boolean(state.busy) || !nested;
            open.setAttribute('aria-label', label + ' 하위 ' + descendants.length + '개 열기'); open.title = open.getAttribute('aria-label');
            if (!nested) open.setAttribute('aria-hidden', 'true');
            if (nested) open.append(element('span', '', '하위 ' + number(descendants.length)), treeIcon('chevron'));
            line.append(select, open);
            const bounds = state.bounds?.meshes?.[node.id];
            if (node.isMesh && bounds?.available) {
                const toggle = element('button', 'lv-tree-bounds');
                toggle.type = 'button';
                toggle.dataset.lvBoundsToggle = 'mesh';
                toggle.dataset.lvBoundsId = node.id;
                toggle.dataset.lvFocus = 'meshBounds:' + node.id;
                toggle.disabled = Boolean(state.busy);
                toggle.title = label + ' 경계 상자';
                toggle.setAttribute('aria-label', toggle.title);
                toggle.setAttribute('aria-pressed', String(bounds.visible === true));
                toggle.append(treeIcon('bounds'));
                line.append(toggle);
            }
            line.append(visible); row.append(line); return row;
        }));
    }

    /**
     * 그룹을 바꾸고 새 목록 또는 방금 나왔던 그룹에 키보드 초점을 둡니다.
     * @param {string} parentId 표시할 그룹, 빈 문자열이면 전체
     * @param {string} [focusId=''] 되돌아온 목록에서 초점을 둘 항목
     * @returns {void}
     */
    function navigateTree(parentId, focusId = '') {
        treeParentId = parentId; meshSignature = '';
        find('[data-lv-tree-path-toggle]').setAttribute('aria-expanded', 'false');
        render();
        const buttons = Array.from(meshList.querySelectorAll('[data-lv-select-mesh]'));
        const target = buttons.find(button => button.dataset.lvSelectMesh === focusId) || buttons[0] || find('[data-lv-tree-parent]');
        find('.lv-tree-viewport').scrollTop = 0;
        target.focus({preventScroll: true}); target.scrollIntoView({block: 'nearest'});
    }

    /**
     * 원본 배열 전체를 복사하지 않고 선택한 속성의 한 페이지만 표시합니다.
     * @param {object | undefined} inspection 실제 검사 상태
     * @param {boolean} busy 파일 작업 진행 여부
     * @returns {void}
     */
    function renderGeometry(inspection, busy) {
        const geometry = inspection?.geometry, meshes = inspection?.meshes || [];
        const probe = inspection?.geometryProbe;
        const select = find('[data-lv-geometry-mesh]'), choices = JSON.stringify(meshes.map(mesh => [mesh.id, mesh.name]));
        if(select.dataset.choices !== choices) {select.dataset.choices = choices; select.replaceChildren(...meshes.map(mesh => new Option(mesh.name, mesh.id)));}
        select.value = inspection?.selectedMeshId || ''; select.disabled = Boolean(busy);
        find('[data-lv-geometry-empty]').hidden = Boolean(geometry);
        find('[data-lv-geometry-content]').hidden = !geometry;
        find('[data-lv-highlight-geometry]').disabled = Boolean(busy) || !geometry;
        if(geometryMeshId !== geometry?.meshId) {geometryMeshId = geometry?.meshId || ''; geometryAttribute = 'position'; geometryStart = 0;}
        const pickKey = probe?.type === 'vertex' && probe.source === 'model' ? geometry?.meshId + ':' + probe.attribute + ':' + probe.row : '';
        if(pickKey && pickKey !== lastModelPick){
            geometryAttribute = probe.attribute;
            geometryStart = Math.floor(probe.row / 32) * 32;
            find('.lv-geometry-array').open = true;
        }
        const attributes = geometry ? [...geometry.attributes, ...(geometry.index ? [geometry.index] : [])] : [];
        if(!attributes.some(attribute => attribute.name === geometryAttribute)) geometryAttribute = attributes[0]?.name || '';
        const attribute = attributes.find(attribute => attribute.name === geometryAttribute), attributeSelect = find('[data-lv-geometry-attribute]');
        const next = JSON.stringify([geometry?.id, geometry?.meshId, attributes, geometryAttribute, geometryStart, busy]);
        if(next !== geometrySignature && find('[data-lv-info-tab="geometry"]').getAttribute('aria-selected') === 'true') {
            geometrySignature = next;
            attributeSelect.replaceChildren(...attributes.map(entry => new Option(entry.name + ' (' + number(entry.count) + ')', entry.name)));
            attributeSelect.value = geometryAttribute; attributeSelect.disabled = Boolean(busy);
            properties(find('[data-lv-geometry-properties]'), attribute ? [['배열', attribute.type], ['항목 수', number(attribute.count)], ['항목 크기', number(attribute.itemSize)], ['정규화', attribute.normalized ? '사용' : '사용 안 함']] : []);
            const page = geometry && attribute ? example.readGeometry(geometryAttribute, geometryStart, 32) : null;
            find('[data-lv-geometry-rows]').replaceChildren(...(page?.rows || []).map(entry => {
                const row = element('tr'), index = element('th'); index.scope = 'row'; index.textContent = entry.row;
                const cell = element('td'), button = element('button', 'lv-geometry-value', entry.values.map(value => Number(value.toPrecision(7))).join(', '));
                button.type = 'button'; button.dataset.lvGeometryRow = entry.row; button.disabled = !entry.canHighlight || Boolean(busy);
                button.setAttribute('aria-label', geometryAttribute + ' ' + entry.row + '행: ' + button.textContent + '. 정점 ' + entry.vertex + ' 표시');
                cell.append(button); row.append(index, cell); return row;
            }));
            find('[data-lv-geometry-range]').textContent = attribute ? (attribute.count ? geometryStart + 1 : 0) + '–' + Math.min(attribute.count, geometryStart + 32) + ' / ' + number(attribute.count) : '';
            find('[data-lv-geometry-count]').textContent = attribute ? number(attribute.count) + '행' : '';
            find('[data-lv-geometry-jump]').max = String(Math.max(0, (attribute?.count || 0) - 1));
            if(document.activeElement !== find('[data-lv-geometry-jump]')) find('[data-lv-geometry-jump]').value = String(geometryStart);
            const slider = find('[data-lv-geometry-slider]'); slider.max = String(Math.max(0, Math.ceil((attribute?.count || 0) / 32) - 1)); slider.value = String(geometryStart / 32); slider.disabled = Boolean(busy) || !attribute?.count;
            find('[data-lv-geometry-page="-1"]').disabled = Boolean(busy) || !attribute || geometryStart === 0;
            find('[data-lv-geometry-page="1"]').disabled = Boolean(busy) || !attribute || geometryStart + 32 >= attribute.count;
            find('[data-lv-geometry-instances]').hidden = !(geometry?.instances > 1);
        }
        find('[data-lv-clear-probe]').disabled = !probe; find('[data-lv-clear-texture-probe]').disabled = !probe && !texturePick;
        const stateLabel = probe?.pinned ? '[고정됨]' : '[미리보기]';
        const vertexLabel = probe?.type === 'vertex' ? '정점 ' + probe.vertex + (probe.face === undefined ? '' : ' · 면 ' + probe.face) : '';
        find('[data-lv-geometry-probe]').textContent = vertexLabel
            ? stateLabel + ' ' + probe.attribute + '[' + probe.row + '] · ' + vertexLabel
                + (probe.normal ? ' · 단위 법선 (' + Object.values(probe.normal).map(value => value.toFixed(3)).join(', ') + ')' : '')
            : '';
        find('[data-lv-texture-probe]').textContent = texturePick?.pending ? '모델의 대응 위치를 확인하는 중입니다.'
            : probe?.type === 'texture' ? probe.objects + '개 사용 메시 중 ' + probe.markedObjects + '개에 ' + probe.matches + '개 위치 ' + (probe.pinned ? '고정' : '표시') + (probe.limited ? ' / 전체 ' + probe.found + '개 중 최대 64개 표시' : '') : '';
        root.querySelectorAll('[data-lv-geometry-row]').forEach(button => {
            const indicated = probe?.type === 'vertex' && probe.attribute === geometryAttribute && probe.row === Number(button.dataset.lvGeometryRow);
            button.dataset.indicated = String(indicated); button.setAttribute('aria-pressed', String(indicated && probe.pinned));
        });
        if(pickKey && pickKey !== lastModelPick) find('[data-lv-geometry-row="' + probe.row + '"]')?.scrollIntoView({block: 'nearest'});
        lastModelPick = pickKey;
        find('[data-lv-model-pin]').textContent = pickKey ? stateLabel : '';
        find('[data-lv-model-attribute]').textContent = pickKey ? probe.attribute + '[' + probe.row + ']' : '';
        find('[data-lv-model-vertex]').textContent = pickKey ? vertexLabel : '';
        if(indicatorFrame === undefined) positionIndicator();
    }

    /**
     * 이미지 여백을 제외한 좌표를 읽으며 키보드로 누르면 중앙을 선택합니다.
     * @param {HTMLElement} surface 텍스처 이미지 버튼
     * @param {MouseEvent} event 포인터 위치
     * @param {boolean} [dragging=false] 이동 중에는 이미지 경계에서 멈출지 여부
     * @returns {{u:number,v:number}|null} 이미지 왼쪽 위 기준 정규화 좌표
     */
    function textureUV(surface, event, dragging = false) {
        const image = surface.querySelector('img'), box = image.getBoundingClientRect();
        if(!image.naturalWidth || !image.naturalHeight) return null;
        if(event.type === 'click' && event.detail === 0) return {u: .5, v: .5};
        const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
        const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
        const u = (event.clientX - box.left - (box.width - width) / 2) / width;
        const v = (event.clientY - box.top - (box.height - height) / 2) / height;
        if(dragging) return {u: Math.min(1, Math.max(0, u)), v: Math.min(1, Math.max(0, v))};
        return u < 0 || u > 1 || v < 0 || v > 1 ? null : {u, v};
    }

    /** @returns {void} 선택점과 좌표를 같은 이미지에 표시하고 작은 화면에서도 좌표표가 잘리지 않게 합니다. */
    function renderTexturePick() {
        if (signal.aborted) return;
        for (const card of root.querySelectorAll('[data-lv-texture-card]')) {
            const selected = texturePick?.key === card.dataset.lvTextureCard, surface = card.querySelector('[data-lv-texture-surface]');
            for (const axis of ['u', 'v']) {
                const output = card.querySelector('[data-lv-texture-' + axis + ']');
                if (output) output.textContent = selected ? texturePick.uv[axis].toFixed(3) : '—';
            }
            if (!surface) continue;
            surface.removeAttribute('data-probing');
            if (!selected) continue;
            const image = surface.querySelector('img'), box = image.getBoundingClientRect(), frame = surface.getBoundingClientRect();
            if (!image.naturalWidth || !frame.width || !frame.height) continue;
            surface.dataset.probing = 'true';
            const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
            const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
            const x = box.left - frame.left + (box.width - width) / 2 + texturePick.uv.u * width;
            const y = box.top - frame.top + (box.height - height) / 2 + texturePick.uv.v * height;
            surface.style.setProperty('--probe-x', x + 'px'); surface.style.setProperty('--probe-y', y + 'px');
            const badge = surface.querySelector('.lv-texture-coordinate');
            badge.textContent = 'U ' + texturePick.uv.u.toFixed(3) + '\nV ' + texturePick.uv.v.toFixed(3);
            const gap = 12, inset = 4;
            const left = x + gap + badge.offsetWidth > frame.width - inset ? x - gap - badge.offsetWidth : x + gap;
            const top = y + gap + badge.offsetHeight > frame.height - inset ? y - gap - badge.offsetHeight : y + gap;
            badge.style.left = Math.max(inset, Math.min(left, frame.width - badge.offsetWidth - inset)) + 'px';
            badge.style.top = Math.max(inset, Math.min(top, frame.height - badge.offsetHeight - inset)) + 'px';
        }
    }

    /** @returns {void} 모델을 바꾸기 전에 현재 검사기의 고정점과 이미지 좌표를 함께 해제합니다. */
    function clearTexturePick() {
        const previous = texturePick; texturePick = undefined; renderTexturePick();
        if (previous && example.getState().selectedRecordId === previous.recordId) void example.inspect('clearGeometryHighlight').catch(() => {});
    }

    /**
     * 현재 모델과 재질에 연결된 이미지 조작을 시작합니다.
     * @param {HTMLElement} surface 텍스처 이미지 버튼
     * @param {MouseEvent} event 이미지 입력
     * @returns {object | undefined} 클릭 또는 드래그 중인 UV 선택
     */
    function startTexturePick(surface, event) {
        const uv = textureUV(surface, event); if (!uv) return;
        const state = example.getState();
        if(state.busy || !state.inspection?.selectedMaterialId) return;
        if(texturePick?.key !== surface.dataset.lvTextureSurface) clearTexturePick();
        const pick = {key: surface.dataset.lvTextureSurface, recordId: state.selectedRecordId,
            materialId: state.inspection.selectedMaterialId, selectSlot: state.inspection.selectedTextureKey !== surface.dataset.lvTextureSurface};
        texturePick = pick;
        moveTexturePick(pick, uv, event.type === 'click');
        return pick;
    }

    /** @param {object} pick 현재 선택 @param {{u:number,v:number}|null} uv 이미지 좌표 @param {boolean} [pin=false] 위치 고정 여부 @returns {void} 좌표를 표시하고 모델 위치 계산을 예약합니다. */
    function moveTexturePick(pick, uv, pin = false) {
        if(!uv || texturePick !== pick || (pick.uv?.u === uv.u && pick.uv?.v === uv.v && pick.pin === pin)) return;
        pick.uv = uv;
        pick.pin = pin;
        pick.pending = true;
        renderTexturePick();
        queueTextureSearch();
    }

    /** @returns {void} 모델 검색을 한 번에 하나만 실행하고 중간 좌표는 가장 최근 값으로 갱신합니다. */
    function queueTextureSearch() {
        if(signal.aborted || textureSearching || textureTimer !== undefined || !texturePick?.pending) return;
        textureTimer = setTimeout(async () => {
            textureTimer = undefined;
            const pick = texturePick;
            if(!pick?.pending || signal.aborted) return;
            textureSearching = true;
            try {
                await run(async () => {
                    try {
                        if(pick.selectSlot) {
                            await example.inspect('selectTexture', pick.key);
                            pick.selectSlot = false;
                        }
                        if(texturePick !== pick || signal.aborted) return;
                        const {uv, pin} = pick;
                        pick.pending = false;
                        await example.inspect('highlightTexture', pick.key, uv, pin);
                    } catch(error) {
                        if(texturePick !== pick) return;
                        texturePick = undefined;
                        throw error;
                    }
                }, false);
            } finally {
                textureSearching = false;
                if(!signal.aborted) render();
                queueTextureSearch();
            }
        }, textureSearchInterval);
    }

    /**
     * 선택한 레이어의 실제 데이터만 표시하고 미지원 기능의 이유를 구분합니다.
     * @param {object} state 뷰어 상태
     * @returns {void}
     */
    function renderInspection(state) {
        const inspection = state.inspection, available = Boolean(inspection?.stats || inspection?.files);
        const nextInspectionKey = (state.selectedRecordId || '') + ':' + available;
        if (inspectionKey !== nextInspectionKey) {
            texturePick = undefined;
            treeParentId = null; treeSelectedId = ''; meshSignature = '';
            find('[data-lv-tree-path-toggle]').setAttribute('aria-expanded', 'false');
            inspectionKey = nextInspectionKey; formatOnly = formatOnly && !available;
            if (formatGuide) formatGuide.open = formatOnly;
        }
        const active = available && !formatOnly, stats = active ? inspection.stats || {} : {};
        if(!active && find('[data-lv-info-tab="details"]').getAttribute('aria-selected') !== 'true') selectTab('info', 'details');
        find('.lv-info-tabs').hidden = !active && !formatOnly;
        if (formatGuide) formatGuide.hidden = !active && !formatOnly;
        const capabilities = active ? inspection.capabilities || {} : {};
        const meshes = active ? inspection.meshes || [] : [];
        const hierarchy = active ? inspection.hierarchy || meshes : [];
        const materials = active ? inspection.materials || [] : [];
        const selectedMaterial = materials.find(material => material.id === inspection?.selectedMaterialId) || materials[0];
        const selectedRecord = (state.records || []).find(record => record.id === state.selectedRecordId);
        if(selectedRecord?.status === 'ready') lastInspectedRecordId = selectedRecord.id;
        const returnRecord = state.records.find(record => record.id === lastInspectedRecordId && record.status === 'ready') || state.records.find(record => record.status === 'ready');
        find('[data-lv-return-inspection]').hidden = active || !returnRecord;
        find('[data-lv-return-inspection]').dataset.record = returnRecord?.id || '';
        find('[data-lv-inspection-label]').textContent = active ? selectedRecord?.label || '' : '형식 안내';
        find('[data-lv-inspection-status]').textContent = active
            ? inspection.reason || '선택한 레이어에서 읽은 실제 형상과 연결 파일을 표시합니다.'
            : formatOnly ? '선택한 형식의 입력 조건입니다. 생성 후 확인할 수 있는 정보는 실제 파일 내용에 따라 달라집니다.' : '생성한 레이어를 선택하면 실제 데이터 정보를 표시합니다.';
        const picked = active ? state.pickedObject : undefined;
        find('[data-lv-picked-object]').hidden = !picked;
        objectInfoTab.dataset.lvHasPicked = String(Boolean(picked));
        if(picked) objectInfoTab.setAttribute('aria-label', '데이터 정보 · 선택한 객체 ' + picked.name);
        else objectInfoTab.removeAttribute('aria-label');
        const pickedSignature = picked ? JSON.stringify([selectedRecord?.label, picked]) : '';
        if(pickedSignature !== pickedInfoSignature){
            pickedInfoSignature = pickedSignature;
            find('[data-lv-picked-name]').textContent = picked?.name || '';
            properties(find('[data-lv-picked-info]'), picked ? [['레이어', selectedRecord.label], ['종류', picked.type],
                ['정점', number(picked.vertices)], ...(Number.isFinite(picked.triangles) ? [['삼각형', number(picked.triangles)]] : []),
                ['재질', number(picked.materialCount)]] : []);
        }
        find('[data-lv-stats-section]').hidden = !active;
        const height = state.heightPreview || (active ? inspection.heightPreview : null);
        const visibleHeightId = height && selectedRecord?.visible && !state.busy ? selectedRecord.id : '';
        if(heightRecordId !== visibleHeightId) clearHeightPointer();
        heightRecordId = visibleHeightId;
        elevation.hidden = !heightRecordId;
        if(heightRecordId){
            find('[data-lv-elevation-range]').textContent = '표본 범위 ' + meters.format(height.min) + ' ~ ' + meters.format(height.max) + ' m';
            find('[data-lv-elevation-tiles]').textContent = '레벨 ' + height.level + ' · 타일 ' + number(height.tiles) + '개';
            queueHeightRead();
        }
        find('[data-lv-height-preview]').hidden = !height;
        find('[data-lv-height-controls]').hidden = !height;
        const heightScale = find('[data-lv-height-scale]');
        if(document.activeElement !== heightScale) heightScale.value = String(height?.verticalScale || 1);
        heightScale.disabled = Boolean(state.busy);
        find('[data-lv-height-scale-reset]').disabled = Boolean(state.busy);
        find('[data-lv-height-preview]').textContent = height ? '레벨 ' + height.level + ' · 원본 타일 ' + number(height.tiles) + '개 · 타일당 ' + height.width + '×' + height.height + ' 표본. 표고 ' + number(height.min) + '–' + number(height.max) + ' m.' + (height.missing ? ' 결측 표본 ' + number(height.missing) + '개.' : '') + (height.missingTiles ? ' 읽지 못한 타일 ' + height.missingTiles + '개.' : '') + (height.emptyTiles ? ' 유효한 면이 없는 타일 ' + height.emptyTiles + '개.' : '') : '';
        find('[data-lv-mesh-section]').hidden = !active;
        if (active) {
            const dimensions = stats.dimensions || stats.size, position = inspection.position;
            const locationRows = [];
            if(position?.center){
                locationRows.push([position.placed ? '뷰어 배치 위치 (경계 중심)' : '위치 (경계 중심)',
                    positionValue(position.center, position.geographic)]);
            }
            if(position?.original) locationRows.push(['원본 배치 위치', positionValue(position.original, true)]);
            properties(find('[data-lv-stats]'), [['정점', number(stats.vertices)], ['삼각형', number(stats.triangles)],
                ['메시', number(stats.meshCount)], ['재질', number(stats.materialCount)], ['텍스처', number(stats.textureCount)],
                ['크기 X', number(dimensions?.x)], ['크기 Y', number(dimensions?.y)], ['크기 Z', number(dimensions?.z)], ['좌표 단위', height ? 'XY EPSG:3857 / Z 미터' : stats.unit || '확인 불가'],
                ...locationRows]);
        }
        const files = active ? inspection.files || [] : [], nextFiles = JSON.stringify(files);
        find('[data-lv-files-section]').hidden = !active;
        if (nextFiles !== fileSignature) {
            fileSignature = nextFiles;
            find('[data-lv-source-files]').replaceChildren(...files.map(file => {
                const row = element('li'); row.append(element('span', '', file.path || file.name), element('small', '', bytes(file.size))); return row;
            }));
            const total = files.reduce((sum, file) => sum + (Number.isFinite(file.size) && file.size >= 0 ? file.size : 0), 0);
            find('[data-lv-source-size]').textContent = files.length + '개 / ' + bytes(total);
        }
        const nextMeshes = JSON.stringify([hierarchy, inspection?.selectedMeshId, state.bounds?.meshes, state.busy, treeParentId]);
        find('[data-lv-mesh-count]').textContent = '메시 ' + number(stats.meshCount ?? meshes.length) + '개';
        find('[data-lv-mesh-empty]').hidden = Boolean(hierarchy.length);
        find('[data-lv-mesh-empty]').textContent = active ? '이 데이터에서 확인할 장면 메시가 없습니다. 이미지·도형·타일 형식은 표시 방식과 로드 범위에 따라 다릅니다.' : '생성한 레이어를 선택하면 메시와 장면 계층을 확인할 수 있습니다.';
        const allMeshesVisible = meshes.length > 0 && meshes.every(mesh => mesh.effectiveVisible !== false);
        const allMeshesToggle = find('[data-lv-show-all-meshes]');
        allMeshesToggle.disabled = Boolean(state.busy) || selectedRecord?.visible !== true || !meshes.length;
        const showAllMeshes = String(!allMeshesVisible);
        if (allMeshesToggle.dataset.lvShowAllMeshes !== showAllMeshes) {
            allMeshesToggle.replaceChildren(treeIcon(allMeshesVisible ? 'eye' : 'hidden'), element('span', '', allMeshesVisible ? '모두 끄기' : '모두 표시'));
            allMeshesToggle.setAttribute('aria-label', allMeshesVisible ? '모든 메시 끄기' : '모든 메시 표시');
            allMeshesToggle.dataset.lvShowAllMeshes = showAllMeshes;
        }
        const meshBounds = Object.values(state.bounds?.meshes || {}).filter(bounds => bounds.available);
        const allBoundsVisible = meshBounds.length > 0 && meshBounds.every(bounds => bounds.visible === true);
        const allBoundsToggle = find('[data-lv-show-all-mesh-bounds]');
        allBoundsToggle.disabled = Boolean(state.busy) || !meshBounds.length;
        const showAllBounds = String(!allBoundsVisible);
        if (allBoundsToggle.dataset.lvShowAllMeshBounds !== showAllBounds) {
            allBoundsToggle.replaceChildren(treeIcon('bounds'), element('span', '', allBoundsVisible ? '경계 상자 모두 끄기' : '경계 상자 모두 켜기'));
            allBoundsToggle.dataset.lvShowAllMeshBounds = showAllBounds;
        }
        if (nextMeshes !== meshSignature) {
            meshSignature = nextMeshes;
            renderMeshTree(hierarchy, state, selectedRecord?.label);
        }
        const selectedNode = hierarchy.find(node => node.id === inspection?.selectedMeshId), appearance = inspection?.meshAppearance;
        const selectedParent = hierarchy.some(node => node.id === selectedNode?.parentId) ? selectedNode.parentId : '';
        find('[data-lv-node-details]').hidden = !selectedNode || selectedNode.id !== treeParentId && selectedParent !== treeParentId;
        find('[data-lv-selected-node-name]').textContent = selectedNode ? sceneNodeLabel(selectedNode, selectedRecord?.label) : '';
        find('[data-lv-selected-node-type]').textContent = selectedNode ? (selectedNode.isMesh ? '메시' : '그룹') + (selectedNode.visible === false ? ' / 숨김' : selectedNode.effectiveVisible === false ? ' / 상위 그룹에서 숨김' : ' / 표시 중') : '';
        find('[data-lv-selected-node-path]').textContent = sceneNodePath(selectedNode, state.selectedRecordId, selectedRecord?.label);
        const actions = find('[data-lv-selected-node-actions]');
        if (actions.dataset.node !== (selectedNode?.id || '')) {
            actions.dataset.node = selectedNode?.id || ''; actions.replaceChildren();
            if (selectedNode) for (const [action, label] of [['fit', '맞춰 보기'], ['isolate', '단독 표시']]) {
                const button = element('button', 'lv-button', label); button.type = 'button'; button.dataset.lvMeshAction = action; button.dataset.lvMeshId = selectedNode.id; button.dataset.apiHelp = 'viewer.meshes'; actions.append(button);
            }
        }
        actions.querySelectorAll('[data-lv-mesh-action]').forEach(button => {button.disabled = Boolean(state.busy);});
        find('[data-lv-mesh-settings]').hidden = !appearance || capabilities.materials === false;
        find('[data-lv-wireframe]').checked = appearance?.wireframe === true;
        find('[data-lv-wireframe]').disabled = Boolean(state.busy);
        const opacity = Number.isFinite(appearance?.opacity) ? appearance.opacity : 1;
        if (document.activeElement !== find('[data-lv-opacity]')) find('[data-lv-opacity]').value = String(opacity);
        find('[data-lv-opacity]').disabled = Boolean(state.busy);
        find('[data-lv-opacity-value]').textContent = appearance?.mixedOpacity ? '재질별로 다름' : Math.round(opacity * 100) + '%';
        renderGeometry(inspection, state.busy);
        find('[data-lv-material-field]').hidden = !materials.length;
        find('[data-lv-material-controls]').hidden = !materials.length;
        find('[data-lv-material-visible]').checked = selectedMaterial?.visible !== false;
        find('[data-lv-material-visible]').disabled = Boolean(state.busy) || !selectedMaterial;
        find('[data-lv-highlight-material]').disabled = Boolean(state.busy) || !selectedMaterial;
        find('[data-lv-material-usage]').textContent = selectedMaterial ? '이 재질을 사용하는 메시 ' + selectedMaterial.meshCount + '개 / ' + (selectedMaterial.visible === false ? '숨김' : '표시 중') : '';
        find('[data-lv-material-empty]').hidden = Boolean(materials.length);
        find('[data-lv-material-empty]').textContent = active ? '이 데이터에서 확인할 재질이 없습니다. 형식에 재질이 없거나 현재 로드된 장면에 재질이 없는 경우입니다.' : '생성한 레이어를 선택하면 실제 재질과 텍스처 맵을 확인할 수 있습니다.';
        const choices = JSON.stringify(materials.map(material => [material.id, material.name]));
        if (materialSelect.dataset.choices !== choices) {
            materialSelect.dataset.choices = choices;
            materialSelect.replaceChildren(...materials.map((material, index) => new Option(material.name || '이름 없는 재질 ' + (index + 1), material.id)));
        }
        materialSelect.value = selectedMaterial?.id || ''; materialSelect.disabled = Boolean(state.busy);
        const nextMaterial = JSON.stringify(selectedMaterial ? [selectedMaterial.id, selectedMaterial.type, selectedMaterial.color, selectedMaterial.opacity,
            selectedMaterial.roughness, selectedMaterial.metalness, selectedMaterial.transparent, selectedMaterial.side] : null);
        if (nextMaterial !== materialSignature) {
            materialSignature = nextMaterial;
            properties(find('[data-lv-material-properties]'), selectedMaterial ? [['재질 유형', selectedMaterial.type || '확인 불가'],
                ['기본 색상', selectedMaterial.color || '설정 없음'], ['불투명도', number(selectedMaterial.opacity)],
                ['거칠기', number(selectedMaterial.roughness)], ['금속성', number(selectedMaterial.metalness)],
                ['투명 처리', typeof selectedMaterial.transparent === 'boolean' ? selectedMaterial.transparent ? '사용' : '사용 안 함' : '확인 불가'],
                ['표시면', ({0: '앞면', 1: '뒷면', 2: '양면'})[selectedMaterial.side] || String(selectedMaterial.side ?? '확인 불가')]] : []);
        }
        if (texturePick && (!active || texturePick.recordId !== state.selectedRecordId || texturePick.materialId !== inspection?.selectedMaterialId
            || !texturePick.pending && (texturePick.key !== inspection?.selectedTextureKey
                || !textureSearching && !inspection?.geometryProbe))) texturePick = undefined;
        const maps = selectedMaterial?.maps || [], nextTextures = JSON.stringify(maps);
        if (nextTextures !== textureSignature) {
            textureSignature = nextTextures;
            const labels = {map: '기본 색상', normalMap: '법선', roughnessMap: '거칠기', metalnessMap: '금속성', emissiveMap: '발광', aoMap: '음영', alphaMap: '알파', bumpMap: '요철', displacementMap: '변위', envMap: '환경'};
            replaceList(find('[data-lv-textures]'), maps.map(map => {
                const card = element('section', 'lv-texture'), title = labels[map.slot] || map.slot || map.label || map.key;
                card.dataset.lvTextureCard = map.key;
                const button = element('button', 'lv-button lv-texture-select', title); button.type = 'button'; button.dataset.lvTexture = map.key;
                button.dataset.lvFocus = 'texture:' + map.key;
                button.setAttribute('aria-label', title + ' 텍스처 선택'); card.append(button);
                const source = typeof map.url === 'string' && /^(?:blob:|https?:|data:image\/)/i.test(map.url) ? map.url : '';
                if (map.previewSupported !== false && source) {
                    const image = document.createElement('img'); image.src = source; image.alt = (map.name || title) + ' 텍스처'; image.loading = 'lazy';
                    image.draggable = false;
                    const surface = element('button', 'lv-texture-surface'); surface.type = 'button'; surface.dataset.lvTextureSurface = map.key;
                    surface.setAttribute('aria-label', title + ' 이미지에서 UV 위치 선택'); surface.dataset.lvFocus = 'textureUV:' + map.key;
                    image.onload = renderTexturePick;
                    const cursor = element('span', 'lv-texture-cursor'); cursor.setAttribute('aria-hidden', 'true'); cursor.append(element('span', 'lv-texture-point'));
                    const badge = element('span', 'lv-texture-coordinate'); badge.setAttribute('aria-hidden', 'true');
                    surface.append(image, cursor, badge); card.append(surface);
                } else card.append(element('p', 'lv-note', map.reason || '이 텍스처는 현재 브라우저에서 이미지 미리보기를 제공하지 않습니다.'));
                card.append(element('p', 'lv-note', [map.name, Number.isFinite(map.width) && Number.isFinite(map.height) ? map.width + ' × ' + map.height + ' px' : '해상도 확인 불가'].filter(Boolean).join(' / ')));
                if (card.querySelector('[data-lv-texture-surface]')) {
                    const coordinates = element('div', 'lv-texture-uv'); coordinates.setAttribute('role', 'status');
                    for (const axis of ['u', 'v']) {
                        const field = element('span', 'lv-texture-value', axis.toUpperCase()), output = element('output', '', '—');
                        output.dataset['lvTexture' + axis.toUpperCase()] = ''; output.setAttribute('aria-label', axis.toUpperCase() + ' 좌표'); field.append(output); coordinates.append(field);
                    }
                    card.append(coordinates, element('p', 'lv-note lv-texture-instruction', '왼쪽 위가 (0, 0)입니다. 이미지에서 누른 채 움직여 위치를 확인하고 놓으면 고정합니다.'));
                }
                return card;
            }));
            if (selectedMaterial && !maps.length) find('[data-lv-textures]').append(element('p', 'lv-note', '이 재질에는 연결된 텍스처 맵이 없습니다.'));
        }

        root.querySelectorAll('[data-lv-texture]').forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.lvTexture === inspection?.selectedTextureKey));
        });
        renderTexturePick();
        const animation = active ? inspection.animations || {} : {}, clips = animation.clips || [];
        const canAnimate = animation.supported === true && clips.length > 0;
        find('[data-lv-animation-note]').textContent = animation.reason || (canAnimate ? '선택한 파일의 실제 애니메이션 클립을 재생합니다.' : active ? '이 데이터에는 재생 가능한 애니메이션 클립이 없습니다.' : '생성한 레이어를 선택하면 애니메이션 지원 여부를 확인할 수 있습니다.');
        find('[data-lv-animation-controls]').hidden = !canAnimate;
        find('[data-lv-animation-controls]').disabled = !canAnimate || Boolean(state.busy);
        const clipSelect = find('[data-lv-animation-clip]'), clipChoices = JSON.stringify(clips);
        if (clipSelect.dataset.choices !== clipChoices) {
            clipSelect.dataset.choices = clipChoices;
            clipSelect.replaceChildren(...clips.map((clip, index) => new Option((clip.name || '이름 없는 클립 ' + (index + 1)) + ' / ' + number(clip.duration) + '초', clip.id)));
        }
        clipSelect.value = animation.selectedId || animation.selectedClipId || '';
        const duration = Number.isFinite(animation.duration) ? Math.max(0, animation.duration) : 0;
        const time = Number.isFinite(animation.time) ? Math.max(0, Math.min(animation.time, duration)) : 0;
        const timeInput = find('[data-lv-animation-time]'); timeInput.max = String(duration);
        if (document.activeElement !== timeInput) timeInput.value = String(time);
        timeInput.disabled = !canAnimate || !duration || Boolean(state.busy);
        find('[data-lv-animation-time-label]').textContent = time.toFixed(2) + ' / ' + duration.toFixed(2) + '초';
        find('[data-lv-animation-speed]').value = String(animation.speed || 1);
        find('[data-lv-animation-loop]').checked = animation.loop !== false;
        find('[data-lv-animation-action="animationPlay"]').disabled = !canAnimate || Boolean(animation.playing) || Boolean(state.busy);
        find('[data-lv-animation-action="animationPause"]').disabled = !canAnimate || !animation.playing || Boolean(state.busy);
        find('[data-lv-animation-action="animationPlay"]').setAttribute('aria-pressed', String(Boolean(animation.playing)));
    }

    /** @returns {void} 길어 스크롤되는 상태 문구에만 전체 내용과 키보드 접근을 제공합니다. */
    function updateStatusTitle() {
        if (statusMessage.clientWidth > 0 && (statusMessage.scrollWidth > statusMessage.clientWidth
            || statusMessage.scrollHeight > statusMessage.clientHeight)) {
            statusMessage.title = statusMessage.textContent;
            statusMessage.tabIndex = 0;
        } else {
            statusMessage.removeAttribute('title');
            statusMessage.removeAttribute('tabindex');
        }
    }

    /**
     * 실제 작업이 끝난 새 안내에만 타이머를 연결하고 반복 상태 알림에서는 유지합니다.
     * @param {object} state 현재 Viewer 상태
     * @param {boolean} busy 파일 처리 중인지 여부
     * @returns {void}
     */
    function updateStatusNotice(state, busy) {
        statusBusy = busy;
        statusTemporary = !busy && state.messageTransient === true;
        if(statusRevision !== state.messageRevision){
            clearTimeout(statusTimer); statusTimer = undefined;
            statusRevision = state.messageRevision; statusExpired = false;
        }
        if(!statusTemporary){clearTimeout(statusTimer); statusTimer = undefined;}
        else if(statusTimer === undefined && !statusExpired){
            const revision = statusRevision;
            statusTimer = setTimeout(() => {
                statusTimer = undefined;
                if(signal.aborted || revision !== statusRevision || !statusTemporary) return;
                statusExpired = true; statusBar.hidden = true;
            }, 4000);
        }
    }

    /**
     * 뷰어 상태를 파일·레이어·옵션과 가이드에 반영합니다.
     * @param {object} [state] 알림에서 공유한 상태, 직접 갱신할 때는 현재 상태를 조회합니다.
     * @returns {void}
     */
    function render(state = example.getState()) {
        if (signal.aborted) return;
        const list = state.items || [], layers = state.records || [], supported = state.formats || [];
        const busy = Boolean(state.busy), selected = list.find(item => item.key === state.selectedKey);
        const hasReadyRecord = layers.some(record => record.status === 'ready');
        const firstPerson = state.cameraPreset === 'firstPerson';
        for(const {button} of axisEntries){
            button.disabled = busy || firstPerson;
            button.title = firstPerson ? '' : button.getAttribute('aria-label');
        }
        find('[data-lv-shading]').value = state.shadingMode || 'realistic';
        objectSelect.disabled = busy || !state.objectPickingAvailable;
        objectSelect.setAttribute('aria-pressed', String(objectSelectionEnabled));
        objectSelect.title = objectSelect.disabled ? '선택할 수 있는 객체가 표시되면 사용할 수 있습니다.'
            : objectSelectionEnabled ? '객체 선택 켜짐. 3D 화면에서 객체를 클릭하세요.' : '객체 선택 켜기';
        find('[data-lv-empty-stage]').hidden = hasReadyRecord || layers.some(record => record.status === 'presenting') || dragDepth > 0;
        if(state.cameraPreset) cameraPreset.value = state.cameraPreset;
        if(Number.isFinite(state.wheelZoomSpeed)) wheelZoom.value = String(state.wheelZoomSpeed);
        find('[data-lv-wheel-zoom-value]').value = wheelZoom.value;
        cameraPreset.disabled = wheelZoom.disabled = busy || !state.cameraPreset;
        if(firstPerson && axisDrag) endAxisDrag();
        axisWidget.dataset.lvAxisInteractive = String(!firstPerson);
        find('[data-lv-wheel-action]').textContent = firstPerson ? '전진·후진' : '확대·축소';
        const autoRotate = find('[data-lv-auto-rotate]'); autoRotate.hidden = !hasReadyRecord || firstPerson || state.tileUpdatesAvailable;
        const rotationEnabled = state.autoRotate === true;
        autoRotate.disabled = busy || firstPerson; autoRotate.setAttribute('aria-pressed', String(rotationEnabled));
        find('[data-lv-auto-rotate-state]').textContent = rotationEnabled ? 'ON' : 'OFF';
        autoRotate.title = rotationEnabled ? '자동 회전 끄기' : '자동 회전 켜기';
        autoRotate.setAttribute('aria-label', (rotationEnabled ? '자동 회전 켜짐. ' : '자동 회전 꺼짐. ') + autoRotate.title);
        find('[data-lv-tile-updates]').hidden = !state.tileUpdatesAvailable;
        const tilePause = find('[data-lv-tile-pause]');
        find('[data-lv-tile-label]').textContent = state.tileUpdatesPaused ? '업데이트 재개' : '업데이트 정지';
        tilePause.setAttribute('aria-label', state.tileUpdatesPaused ? '업데이트 재개: 뷰어 전체 타일 갱신 재개' : '업데이트 정지: 뷰어 전체 타일 갱신 일시정지');
        tilePause.title = state.tileUpdatesPaused ? '타일 자동 업데이트 재개 · 현재 카메라 영역을 불러옵니다.' : '타일 자동 업데이트 일시정지 · 카메라 조작과 화면 표시는 유지합니다.';
        find('[data-lv-tile-icon]').setAttribute('d', state.tileUpdatesPaused ? 'M7 4l14 8-14 8z' : 'M6 5h4v14H6zM14 5h4v14h-4z');
        tilePause.setAttribute('aria-pressed', String(state.tileUpdatesPaused === true));
        find('[data-lv-tile-state]').textContent = state.tileUpdatesPaused ? '현재 타일 유지 · 진행 중 작업은 마무리합니다.'
            : state.tileUpdatesBlocked ? '다른 작업이 타일 갱신을 중지하고 있습니다.' : '뷰어 전체 타일에 적용합니다.';
        workbench.setAttribute('aria-busy', String(busy));
        elevation.setAttribute('aria-busy', String(Boolean(state.heightLoading)));
        const message = state.message || '파일을 열거나 화면 위에 끌어 놓으세요.';
        const statusChanged = statusMessage.textContent !== message;
        if (statusChanged) statusMessage.textContent = message;
        const error = String(localError || state.error || ''); if(!error) dismissedError = '';
        updateStatusNotice(state, busy);
        const errorHidden = !error || error === dismissedError;
        const errorChanged = errorMessage.textContent !== error;
        const errorShown = errorBox.hidden && !errorHidden;
        if(errorChanged) errorMessage.textContent = error;
        errorBox.hidden = errorHidden;
        if(errorChanged || errorShown) errorMessage.scrollTop = 0;
        find('[data-lv-cancel]').hidden = !busy;
        const progress = find('[data-lv-progress]'); progress.hidden = !busy;
        find('[data-lv-height-loading]').hidden = !state.heightLoading;
        find('[data-lv-height-status]').textContent = state.heightMessage || '';
        const heightProgress = find('[data-lv-height-progress]'); heightProgress.hidden = !state.heightLoading;
        const heightValue = state.heightProgress?.total ? state.heightProgress.completed / state.heightProgress.total : undefined;
        if(Number.isFinite(heightValue)) {heightProgress.max = 1; heightProgress.value = heightValue;}
        else heightProgress.removeAttribute('value');
        progress.setAttribute('aria-label', state.tileUpdatesPaused ? '타일 갱신 일시정지 중' : '파일 처리 진행');
        const value = typeof state.progress === 'number' ? state.progress
            : state.progress?.total ? (state.progress.completed ?? state.progress.loaded) / state.progress.total : undefined;
        if (Number.isFinite(value)) {progress.max = value > 1 ? 100 : 1; progress.value = value;}
        else progress.removeAttribute('value');
        root.querySelectorAll('[data-lv-open-files], [data-lv-open-directory], [data-lv-load-sample], [data-lv-sample], [data-lv-file-input]')
            .forEach(control => {control.disabled = busy;});
        const selection = find('[data-lv-sample]'), nextList = JSON.stringify(layers.map(record => [record.id, record.label, record.status, record.sampleId]));
        if (nextList !== listSignature) {
            listSignature = nextList;
            const samples = document.createElement('optgroup'); samples.label = '기본 샘플';
            for (const [value, label] of [['obj', 'OBJ 모델'], ['gltf', 'glTF 모델'], ['geojson', 'GeoJSON 도형'], ['height', '고도 데이터']]) samples.append(new Option(label, value));
            const loaded = document.createElement('optgroup'); loaded.label = '불러온 데이터';
            for (const record of layers.filter(record => !record.sampleId)) {
                const option = new Option(record.label, 'record:' + record.id); option.disabled = record.status !== 'ready'; loaded.append(option);
            }
            selection.replaceChildren(new Option('데이터 선택', ''), samples, ...(loaded.children.length ? [loaded] : []));
        }
        const chosen = layers.find(record => record.id === state.selectedRecordId);
        selection.value = chosen ? chosen.sampleId || 'record:' + chosen.id : '';
        selection.title = selection.selectedOptions[0]?.textContent || '데이터 목록';
        find('[data-lv-load-sample]').disabled = busy || !selection.value;
        find('[data-lv-clear]').disabled = busy || (!layers.length && !list.length);
        find('[data-lv-fit-all]').disabled = busy || !layers.length;
        const fileRows = [...list, ...(state.standaloneDiagnostics || [])];
        if(standalone && intro && guideLink){
            const guideHost = fileRows.length || layers.length ? guideHome : intro;
            if(guideLink.parentElement !== guideHost) guideHost.prepend(guideLink);
        }
        find('[data-lv-file-count]').textContent = fileRows.length + '개';
        find('[data-lv-record-count]').textContent = String(layers.length);
        find('[data-lv-items-empty]').hidden = Boolean(fileRows.length);
        find('[data-lv-records-empty]').hidden = Boolean(layers.length);

        const sourceList = find('[data-lv-source-list]'); sourceList.hidden = !fileRows.length;
        find('[data-lv-source-count]').textContent = String(fileRows.length);
        const nextItems = JSON.stringify([fileRows.map(item => [item.key, item.label, item.path, item.creationStatus, item.diagnostics]), state.selectedKey, busy]);
        if (nextItems !== itemSignature) {
            itemSignature = nextItems;
            sourceList.open = fileRows.some(item => item.creationStatus !== 'ready' || item.diagnostics?.length);
            const currentKeys = new Set(fileRows.map(fileRowKey));
            for(const key of collapsedFileDetails) if(!currentKeys.has(key)) collapsedFileDetails.delete(key);
            replaceList(items, fileRows.map((item, index) => renderFileRow(item, state.selectedKey, busy, index)));
        }
        const nextRecords = JSON.stringify([layers, state.selectedRecordId, busy, state.tileUpdatesPaused]);
        if (nextRecords !== recordSignature) {
            recordSignature = nextRecords;
            replaceList(records, layers.map(record => {
                const row = element('li', 'lv-record');
                const status = record.error || ({ready: record.visible === false ? '숨김' : '표시 중', loading: '불러오는 중', presenting: '화면에 표시하는 중', error: '불러오기 실패'}[record.status] || '준비됨');
                const button = rowButton(record.label, status, 'lvSelectRecord', record.id, record.id === state.selectedRecordId);
                button.disabled = busy;
                const header = element('div', 'lv-record-header'), actions = element('div', 'lv-card-actions');
                header.append(button, actions);
                if (record.datasetBounds?.available) {
                    const toggle = element('button', 'lv-button lv-card-icon-button lv-record-bounds');
                    toggle.type = 'button';
                    toggle.dataset.lvBoundsToggle = 'dataset';
                    toggle.dataset.lvBoundsId = record.id;
                    toggle.dataset.lvFocus = 'datasetBounds:' + record.id;
                    toggle.disabled = busy;
                    toggle.title = record.label + ' 경계 상자';
                    toggle.setAttribute('aria-label', toggle.title);
                    toggle.setAttribute('aria-pressed', String(record.datasetBounds.visible === true));
                    toggle.append(treeIcon('bounds'));
                    actions.append(toggle);
                }
                row.append(header);
                const shown = record.visible !== false;
                const commands = [['show', shown ? '숨기기' : '표시하기', shown ? 'eye' : 'hidden'],
                    ['fit', '위치 보기', 'location'], ['remove', '삭제', 'trash']];
                if(record.canConfigure) commands.push(['configure', '생성 방식 설정']);
                for (const [action, label, icon] of commands) {
                    const control = element('button', icon ? 'lv-button lv-card-icon-button' : 'lv-button', icon ? '' : label);
                    control.type = 'button'; control.dataset.lvRecordAction = action;
                    control.dataset.lvRecordId = record.id; control.dataset.lvFocus = action + ':' + record.id;
                    control.dataset.apiHelp = action === 'remove' ? 'viewer.dispose' : 'viewer.display';
                    control.setAttribute('aria-label', record.label + ' ' + label);
                    control.disabled = busy && (action === 'configure' || !(state.tileUpdatesPaused && (action === 'remove' || record.status === 'ready')));
                    if(action === 'show'){
                        control.classList.add('lv-record-visibility');
                        control.setAttribute('aria-pressed', String(shown));
                    }
                    if(icon){
                        control.title = label;
                        control.append(treeIcon(icon));
                        actions.append(control);
                    }else{
                        control.setAttribute('aria-haspopup', 'dialog');
                        const settings = element('div', 'lv-row-actions');
                        settings.append(control);
                        row.append(settings);
                    }
                }
                return row;
            }));
        }
        const nextFormats = JSON.stringify([supported, state.guide?.id]);
        if (formats && nextFormats !== formatSignature) {
            formatSignature = nextFormats;
            replaceList(formats, supported.map(format => {
                const button = element('button', 'lv-button', format.label); button.type = 'button'; button.dataset.lvFormat = format.id;
                button.dataset.lvFocus = 'format:' + format.id; button.setAttribute('aria-pressed', String(format.id === state.guide?.id));
                button.title = format.group || format.label; return button;
            }));
        }

        form.hidden = !selected;
        if (selected) {
            const candidates = selected.candidates || [], options = state.options || selected.options || {};
            const {type: wanted, requiresSourceCRS, supportsBuildingFields} = example.getInputRules(selected, options);
            const choices = candidates.map(candidate => candidate.type + ':' + candidate.label).join('|');
            if (type.dataset.choices !== choices) {
                type.dataset.choices = choices;
                type.replaceChildren(...candidates.map(candidate => new Option(candidate.label, candidate.type)));
            }
            type.value = wanted || '';
            crs.value = options.sourceCRS || selected.sourceCRS || '';
            const available = selected.creationStatus === undefined || selected.creationStatus === 'available';
            const chooseOutput = selected.outputChoice;
            const canRetry = !selected.error && (chooseOutput || available || selected.creationStatus === 'error' || selected.creationStatus === 'removed');
            const retry = find('[data-lv-retry-preview]');
            retry.hidden = !canRetry; retry.disabled = busy;
            retry.textContent = chooseOutput ? '생성 방식 설정'
                : available || selected.creationStatus === 'waiting' ? selected.kind === 'image' ? '이미지 열기'
                    : selected.kind === 'model' ? '이 모델 열기' : '미리보기 만들기' : '미리보기 다시 만들기';
            if(chooseOutput) retry.setAttribute('aria-haspopup', 'dialog');
            else retry.removeAttribute('aria-haspopup');
            form.hidden = !canRetry && candidates.length < 2 && !requiresSourceCRS && !supportsBuildingFields
                && !selected.error && !selected.creationError && !selected.warnings?.length;
            type.closest('label').hidden = chooseOutput || candidates.length < 2;
            find('[data-lv-shape-fields]').hidden = chooseOutput || !supportsBuildingFields;
            if (document.activeElement !== fieldHeight) fieldHeight.value = options.fieldHeight || '';
            if (document.activeElement !== fieldFloor) fieldFloor.value = options.fieldFloor || '';
            find('[data-lv-crs-field]').hidden = chooseOutput || !requiresSourceCRS;
            find('[data-lv-item-summary]').textContent = selected.path || selected.label;
            find('[data-lv-item-warnings]').replaceChildren(...[...(selected.error ? [selected.error] : []), ...(selected.creationError ? [selected.creationError] : []), ...(selected.warnings || [])].map(message => element('li', '', message)));
            form.querySelectorAll('input, select').forEach(control => {control.disabled = busy;});
            type.disabled = busy || candidates.length < 2;
        }

        const guide = state.guide || {}, nextGuide = JSON.stringify(guide);
        const animationTab = find('[data-lv-info-tab="animation"]'), supportsAnimation = state.supportsAnimation === true;
        animationTab.hidden = !supportsAnimation;
        find('.lv-info-tabs').style.setProperty('--lv-tab-count', supportsAnimation ? '4' : '3');
        if (!supportsAnimation && animationTab.getAttribute('aria-selected') === 'true') selectTab('info', 'details');
        if (guideTitle && nextGuide !== guideSignature) {
            guideSignature = nextGuide;
            guideTitle.textContent = guide.label || '지원 형식을 선택하세요';
            find('[data-lv-guide-description]').textContent = guide.description || '파일을 열거나 지원 형식을 선택해 입력 조건을 확인하세요.';
            for (const [selector, values, empty] of [
                ['[data-lv-required-files]', guide.requiredFiles, '형식을 선택하면 표시합니다.'],
                ['[data-lv-optional-files]', guide.optionalFiles, '추가 파일이 없습니다.'],
                ['[data-lv-guide-steps]', guide.steps, '파일을 열고 생성 방식을 선택한 뒤 생성하세요.'],
                ['[data-lv-guide-limitations]', guide.limitations, '파일의 좌표와 보조 파일 구성을 먼저 확인하세요.']
            ]) find(selector).replaceChildren(...(values?.length ? values : [empty]).map(value => element('li', '', value)));
            find('[data-lv-guide-features]').replaceChildren(...(guide.features?.length ? guide.features : ['생성한 데이터에 실제 포함된 형상·재질·애니메이션 지원 여부를 확인합니다.']).map(value => element('li', '', value)));
        }
        renderInspection(state);
        renderLayout();
        if(state.modelSelectionRequired) renderOutputDialog();
        renderModelChoice(state);
        if(!state.modelSelectionRequired) renderOutputDialog(state.busy ? undefined : state.outputDialog, state.busy);
        if (statusChanged) updateStatusTitle();
    }

    root.addEventListener('click', event => {
        const button = event.target.closest('button'); if (!button || button.disabled) return;
        if(button.dataset.lvChooseModel) void run(() => example.chooseModel(button.dataset.lvChooseModel));
        else if(button.hasAttribute('data-lv-model-cancel')) void run(() => example.cancel());
        else if(button.hasAttribute('data-lv-output-cancel')) example.dismissOutputSetup();
        else if(button.dataset.lvAxis) void run(async () => {
            guideInput = true; startGuideInteraction();
            try {await example.orientAxis(button.dataset.lvAxis);}
            finally {endGuideInteraction();}
        });
        else if(button.hasAttribute('data-lv-return-inspection')) {clearTexturePick(); formatOnly = false; void run(() => example.view(button.dataset.record));}
        else if(button.hasAttribute('data-lv-dismiss-error')) {
            dismissedError = String(localError || example.getState().error || ''); errorBox.hidden = true;
            if(errorBox.contains(document.activeElement)) moreSummary.focus({preventScroll: true});
        }
        else if (button.hasAttribute('data-lv-geometry-row')) void runInspection('highlightVertex', geometryAttribute, Number(button.dataset.lvGeometryRow), true);
        else if(button.hasAttribute('data-lv-geometry-go')) {
            const input = find('[data-lv-geometry-jump]'); if(!input.reportValidity()) return;
            const row = Number(input.value); geometryStart = Math.floor(row / 32) * 32; render();
            const target = find('[data-lv-geometry-row="' + row + '"]'); target?.focus(); target?.scrollIntoView({block: 'nearest'});
        }
        else if(button.dataset.lvGeometryPage) {geometryStart = Math.max(0, geometryStart + Number(button.dataset.lvGeometryPage) * 32); render();}
        else if(button.hasAttribute('data-lv-highlight-geometry')) void runInspection('highlightMesh', find('[data-lv-geometry-mesh]').value);
        else if(button.hasAttribute('data-lv-highlight-material')) {texturePick = undefined; void runInspection('selectMaterial', materialSelect.value);}
        else if(button.hasAttribute('data-lv-clear-probe') || button.hasAttribute('data-lv-clear-texture-probe')) {texturePick = undefined; renderTexturePick(); void runInspection('clearGeometryHighlight');}
        else if(button.dataset.lvTextureSurface) {if(event.detail === 0) startTexturePick(button, event);}
        else if (button.hasAttribute('data-lv-tree-path-toggle')) {
            const expanded = button.getAttribute('aria-expanded') !== 'true';
            button.setAttribute('aria-expanded', String(expanded));
            find('[data-lv-tree-breadcrumb]').hidden = !expanded;
        }
        else if (button.hasAttribute('data-lv-tree-navigate')) {
            const previous = treeParentId; navigateTree(button.dataset.lvTreeNavigate, previous);
        }
        else if (button.dataset.lvTreeOpen) {
            const id = button.dataset.lvTreeOpen; navigateTree(id);
            void runInspection('selectMesh', id);
        }
        else if (button.hasAttribute('data-lv-close-panel')) {
            mobilePanel = 'map'; renderLayout(); resizeScene(); moreSummary.focus({preventScroll: true});
        }
        else if (button.dataset.lvTogglePanel) {
            const panel = button.dataset.lvTogglePanel;
            if (compact) mobilePanel = mobilePanel === panel ? 'map' : panel;
            else panelOpen[panel] = !panelOpen[panel];
            renderLayout(); resizeScene();
        }
        else if (button.hasAttribute('data-lv-open-files')) {outputReturnFocus = button; input.click();}
        else if (button.hasAttribute('data-lv-open-directory')) {
            outputReturnFocus = button;
            clearTexturePick(); panelOpen.files = true; mobilePanel = 'files'; selectTab('input', 'files');
            void run(() => example.openDirectory());
        }
        else if (button.hasAttribute('data-lv-load-sample')) void run(() => viewSelected(find('[data-lv-sample]').value));
        else if (button.hasAttribute('data-lv-retry-preview')) {
            const state = example.getState();
            const item = state.items.find(value => value.key === state.selectedKey);
            if(item?.outputChoice){outputReturnFocus = button; example.openOutputSetup();}
            else void run(() => example.createSelected());
        }
        else if (button.hasAttribute('data-lv-clear')) void run(async () => {await example.clear(); if (compact) mobilePanel = 'map';});
        else if (button.hasAttribute('data-lv-cancel') || button.hasAttribute('data-lv-height-cancel')) void run(() => {resetDrop(); return example.cancel();});
        else if (button === objectSelect) {objectSelectionEnabled = !objectSelectionEnabled; render();}
        else if (button.hasAttribute('data-lv-fit-all')) void run(() => example.fit());
        else if (button.dataset.lvBoundsToggle) void run(() => example.setBoundsVisible(
            button.dataset.lvBoundsToggle, button.getAttribute('aria-pressed') !== 'true', button.dataset.lvBoundsId));
        else if (button.hasAttribute('data-lv-auto-rotate')) void run(() => example.setAutoRotate(!example.getState().autoRotate));
        else if (button.hasAttribute('data-lv-tile-pause')) void run(() => example.setTileUpdatesPaused(!example.getState().tileUpdatesPaused));
        else if(button.hasAttribute('data-lv-height-scale-reset')) void run(() => example.setHeightScale(1));
        else if (button.dataset.lvMobile) {mobilePanel = button.dataset.lvMobile; renderLayout();}
        else if (button.dataset.lvInputTab) selectTab('input', button.dataset.lvInputTab);
        else if (button.dataset.lvInfoTab) selectTab('info', button.dataset.lvInfoTab);
        else if (button.dataset.lvToggleFileDetails) {
            const key = button.dataset.lvToggleFileDetails;
            const details = document.getElementById(button.getAttribute('aria-controls'));
            const expanded = details.hidden;
            if(expanded) collapsedFileDetails.delete(key);
            else collapsedFileDetails.add(key);
            setFileDetailsExpanded(button, details, expanded);
        }
        else if (button.hasAttribute('data-lv-remove-file')) {
            void run(async () => {
                await example.removeFile(button.dataset.lvRemoveFile, button.dataset.lvFilePath);
                if(!button.isConnected && document.activeElement === document.body){
                    const list = find('[data-lv-source-list]');
                    (list.hidden ? moreSummary : list.querySelector('summary')).focus({preventScroll: true});
                }
            });
        }
        else if (button.dataset.lvSelectItem) {
            clearTexturePick(); formatOnly = false;
            const key = button.dataset.lvSelectItem, state = example.getState();
            const recordId = example.getReadyRecordId(key);
            selectTab('info', 'details');
            if(!recordId && state.items.some(item => item.key === key && item.outputChoice)){
                outputReturnFocus = button; example.openOutputSetup(key);
            }
            else void run(() => recordId ? example.view(recordId) : example.selectItem(key));
        }
        else if (button.dataset.lvSelectRecord) {clearTexturePick(); formatOnly = false; void run(() => example.selectRecord(button.dataset.lvSelectRecord));}
        else if (formatGuide && button.dataset.lvFormat) {
            panelOpen.guide = true; formatOnly = true; selectTab('info', 'details'); formatGuide.open = true;
            void run(() => example.selectFormat(button.dataset.lvFormat)); if (compact) {mobilePanel = 'guide'; renderLayout();}
        } else if (button.dataset.lvRecordAction) {
            const id = button.dataset.lvRecordId, action = button.dataset.lvRecordAction;
            if(action === 'configure'){
                outputReturnFocus = button; example.openRecordOutputSetup(id); return;
            }
            void run(() => action === 'show' ? example.show(id, example.getState().records.find(record => record.id === id)?.visible === false)
                : action === 'fit' ? example.fit(id) : example.remove(id));
            if (action === 'fit' && compact) {mobilePanel = 'map'; renderLayout();}
        } else if (button.dataset.lvSelectMesh) void runInspection('selectMesh', button.dataset.lvSelectMesh);
        else if (button.hasAttribute('data-lv-show-all-meshes')) void runInspection('setAllMeshesVisible', button.dataset.lvShowAllMeshes === 'true');
        else if (button.hasAttribute('data-lv-show-all-mesh-bounds')) void run(() => example.setAllMeshBoundsVisible(button.dataset.lvShowAllMeshBounds === 'true'));
        else if (button.dataset.lvMeshAction) {
            const id = button.dataset.lvMeshId, action = button.dataset.lvMeshAction;
            const inspection = example.getState().inspection;
            const mesh = (inspection?.hierarchy || inspection?.meshes || []).find(mesh => mesh.id === id);
            if(action === 'visible') void runInspection('setMeshVisible', id, mesh?.visible === false);
            else void runInspection(action === 'fit' ? 'fitMesh' : 'isolateMesh', id);
        } else if (button.dataset.lvTexture) {texturePick = undefined; renderTexturePick(); void runInspection('selectTexture', button.dataset.lvTexture);}
        else if (button.dataset.lvAnimationAction) void runInspection(button.dataset.lvAnimationAction);
    }, {signal});
    root.addEventListener('change', event => {
        if (event.target === input) {
            const files = Array.from(event.target.files || []); event.target.value = '';
            if (files.length) {
                clearTexturePick(); panelOpen.files = true; mobilePanel = 'files';
                void run(() => example.openFiles(files, undefined, false, true));
            }
        } else if (event.target === find('[data-lv-sample]')) void run(() => viewSelected(event.target.value));
        else if (event.target === type) void run(() => example.setOptions({type: type.value}));
        else if (event.target === crs) void run(() => example.setOptions({sourceCRS: crs.value}));
        else if (event.target === fieldHeight) void run(() => example.setOptions({fieldHeight: fieldHeight.value}));
        else if (event.target === fieldFloor) void run(() => example.setOptions({fieldFloor: fieldFloor.value}));
        else if(event.target.matches('[data-lv-height-scale]')) {
            if(event.target.reportValidity()) void run(() => example.setHeightScale(event.target.valueAsNumber));
        }
        else if (event.target === materialSelect) void runInspection('selectMaterial', materialSelect.value);
        else if (event.target.matches('[data-lv-shading]')) void run(() => example.setShadingMode(event.target.value));
        else if (event.target.matches('[data-lv-material-visible]')) {
            if(!event.target.checked){texturePick = undefined; renderTexturePick();}
            void runInspection('setMaterialVisible', event.target.checked);
        }
        else if (event.target.matches('[data-lv-geometry-mesh]')) void runInspection('selectMesh', event.target.value);
        else if (event.target.matches('[data-lv-geometry-attribute]')) {geometryAttribute = event.target.value; geometryStart = 0; void runInspection('clearGeometryHighlight');}
        else if (event.target.matches('[data-lv-wireframe]')) void runInspection('setMeshWireframe', event.target.checked);
        else if (event.target.matches('[data-lv-animation-clip]')) void runInspection('animationSelect', event.target.value);
        else if (event.target.matches('[data-lv-animation-speed]')) void runInspection('animationSpeed', Number(event.target.value));
        else if (event.target.matches('[data-lv-animation-loop]')) void runInspection('animationLoop', event.target.checked);
    }, {signal});
    root.addEventListener('pointerover', event => {
        const row = event.target.closest('[data-lv-geometry-row]');
        if(row && !row.disabled && !row.contains(event.relatedTarget)) void runInspection('highlightVertex', geometryAttribute, Number(row.dataset.lvGeometryRow));
    }, {signal});
    root.addEventListener('pointerout', event => {
        const row = event.target.closest('[data-lv-geometry-row]');
        if(row && !row.contains(event.relatedTarget)) void runInspection('clearGeometryPreview');
    }, {signal});
    root.addEventListener('focusin', event => {
        if(event.target.matches('[data-lv-geometry-row]')) void runInspection('highlightVertex', geometryAttribute, Number(event.target.dataset.lvGeometryRow));
    }, {signal});
    root.addEventListener('pointerdown', event => {
        if(!event.isPrimary || event.button !== 0) return;
        const surface = event.target.closest('[data-lv-texture-surface]');
        if(!surface || surface.disabled) return;
        const pick = startTexturePick(surface, event);
        if(!pick) return;
        textureDrag = {surface, pick, pointerId: event.pointerId};
        surface.setPointerCapture(event.pointerId);
    }, {signal});
    root.addEventListener('pointermove', event => {
        if(textureDrag?.pointerId === event.pointerId) {
            moveTexturePick(textureDrag.pick, textureUV(textureDrag.surface, event, true));
        }
    }, {signal});
    for(const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, event => {
        if(textureDrag?.pointerId !== event.pointerId) return;
        const {pick, surface} = textureDrag;
        const uv = type === 'pointerup' ? textureUV(surface, event, true) : null;
        moveTexturePick(pick, uv || pick.uv, true);
        textureDrag = undefined;
    }, {signal});
    root.addEventListener('input', event => {
        if(event.target.matches('[data-lv-geometry-slider]')) {geometryStart = Number(event.target.value) * 32; render();}
        else if (event.target.matches('[data-lv-opacity]')) void runInspection('setMeshOpacity', Number(event.target.value));
        else if (event.target.matches('[data-lv-animation-time]')) void runInspection('animationSeek', Number(event.target.value));
    }, {signal});
    form.addEventListener('submit', event => {
        event.preventDefault();
    }, {signal});
    root.addEventListener('keydown', event => {
        if(event.key === 'Enter' && event.target.matches('[data-lv-geometry-jump]')) {event.preventDefault(); find('[data-lv-geometry-go]').click(); return;}
        const treeButton = event.target.closest('[data-lv-select-mesh]');
        if (treeButton && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            const row = treeButton.closest('.lv-tree-node');
            if (event.key === 'ArrowRight') row.querySelector('[data-lv-tree-open]:not(:disabled)')?.click();
            else if (event.key === 'ArrowLeft') find('[data-lv-tree-parent]:not(:disabled)')?.click();
            else {
                const visible = Array.from(meshList.querySelectorAll('[data-lv-select-mesh]'));
                const index = visible.indexOf(treeButton), next = event.key === 'Home' ? 0 : event.key === 'End' ? visible.length - 1 : Math.max(0, Math.min(visible.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
                visible[next]?.focus();
            }
            return;
        }
        const button = event.target.closest('[role="tab"]'); if (!button || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        const group = button.hasAttribute('data-lv-input-tab') ? 'input' : 'info';
        const tabs = Array.from(button.closest('[role="tablist"]').querySelectorAll('[role="tab"]')).filter(tab => !tab.hidden);
        const index = tabs.indexOf(button), next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
            : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        event.preventDefault(); selectTab(group, tabs[next].dataset[group === 'input' ? 'lvInputTab' : 'lvInfoTab']); tabs[next].focus();
    }, {signal});
    const isFileDrag = event => Array.from(event.dataTransfer?.types || []).includes('Files');
    /** @returns {void} 지도 밖으로 이동하거나 지형을 전환하면 이전 표고를 지웁니다. */
    function clearHeightPointer(){
        clearTimeout(heightTimer); heightTimer = undefined; heightPointer = undefined;
        elevationValue.textContent = heightHint;
    }
    /** @returns {void} 포인터와 카메라가 연속해서 움직여도 최근 위치에서만 지형을 조회합니다. */
    function queueHeightRead(){
        if(!heightPointer || heightTimer !== undefined) return;
        heightTimer = setTimeout(() => {
            heightTimer = undefined;
            const {x, y} = heightPointer;
            const map = document.elementFromPoint(x, y)?.closest('#map');
            if(!map || !stage.contains(map)){clearHeightPointer(); return;}
            const box = map.getBoundingClientRect();
            const height = example.readHeight({x: (x - box.left) / box.width * 2 - 1, y: 1 - (y - box.top) / box.height * 2});
            const value = Number.isFinite(height) ? meters.format(height) + ' m' : heightHint;
            if(elevationValue.textContent !== value) elevationValue.textContent = value;
        }, 80);
    }
    /** @param {PointerEvent | MouseEvent} event 지형 위의 포인터 또는 탭 @returns {void} */
    function trackHeight(event){
        if(!heightRecordId) return;
        if(event.buttons || !event.target.closest('#map')){if(heightPointer) clearHeightPointer(); return;}
        heightPointer = {x: event.clientX, y: event.clientY}; queueHeightRead();
    }
    axisControl?.addEventListener('change', queueHeightRead);
    viewer.addEventListener('pointermove', trackHeight, {signal});
    viewer.addEventListener('click', trackHeight, {signal});
    viewer.addEventListener('pointerleave', clearHeightPointer, {signal});
    /** @param {MouseEvent} event 지도 위 클릭 @returns {void} 현재 도구에 맞춰 객체를 선택하거나 정점을 고정합니다. */
    function pickModel(event) {
        const map = event.target.closest('#map');
        if(!map) return;
        const state = example.getState();
        if(state.busy) return;
        const box = map.getBoundingClientRect();
        const ndc = {x: (event.clientX - box.left) / box.width * 2 - 1, y: 1 - (event.clientY - box.top) / box.height * 2};
        const geometryTab = find('[data-lv-info-tab="geometry"]').getAttribute('aria-selected') === 'true';
        if(geometryTab && (compact || panelOpen.guide) && state.inspection?.meshes?.length
            && state.records.some(record => record.id === state.selectedRecordId && record.visible)){
            void runInspection('pickGeometry', ndc, geometryAttribute, true);
        } else if(objectSelectionEnabled && state.objectPickingAvailable){
            const materialTab = find('[data-lv-info-tab="materials"]').getAttribute('aria-selected') === 'true'
                && (compact || panelOpen.guide);
            void run(() => {
                if(!example.pickObject(ndc, materialTab ? 'material' : 'object')) return;
                if(materialTab){
                    const current = example.getState(), inspection = current.inspection, probe = inspection?.geometryProbe;
                    texturePick = probe?.type === 'texture' && probe.source === 'model' && probe.uv ? {
                        recordId: current.selectedRecordId, materialId: inspection.selectedMaterialId,
                        key: probe.textureKey, uv: {...probe.uv}, pin: true, pending: false
                    } : undefined;
                    renderTexturePick();
                }else clearTexturePick();
                formatOnly = false;
                panelOpen.guide = true;
                if(!materialTab && find('[data-lv-info-tab="details"]').getAttribute('aria-selected') !== 'true') selectTab('info', 'details');
            });
        }
    }
    viewer.addEventListener('pointerdown', event => {
        modelDown = event.isPrimary && event.button === 0 && event.target.closest('#map') ? {x: event.clientX, y: event.clientY} : undefined;
    }, {signal});
    viewer.addEventListener('pointermove', event => {
        if(modelDown && Math.hypot(event.clientX - modelDown.x, event.clientY - modelDown.y) >= modelClickTolerance) modelDown = undefined;
    }, {signal});
    viewer.addEventListener('click', event => {
        if(modelDown && Math.hypot(event.clientX - modelDown.x, event.clientY - modelDown.y) < modelClickTolerance) pickModel(event);
        modelDown = undefined;
    }, {signal});
    viewer.addEventListener('pointercancel', () => {modelDown = undefined;}, {signal});
    viewer.addEventListener('dragenter', event => {
        if (!isFileDrag(event)) return; event.preventDefault(); dragDepth++;
        if (!example.getState().busy) {find('[data-lv-drop-overlay]').hidden = false; find('[data-lv-empty-stage]').hidden = true;}
    }, {signal});
    viewer.addEventListener('dragover', event => {if (isFileDrag(event)) {event.preventDefault(); event.dataTransfer.dropEffect = example.getState().busy ? 'none' : 'copy';}}, {signal});
    viewer.addEventListener('dragleave', event => {if (isFileDrag(event) && --dragDepth <= 0) resetDrop();}, {signal});
    viewer.addEventListener('dragend', () => {if (dragDepth > 0) resetDrop();}, {signal});
    document.addEventListener('keydown', event => {if (event.key === 'Escape' && dragDepth > 0) resetDrop();}, {signal});
    viewer.addEventListener('drop', event => {
        if (!isFileDrag(event)) return; event.preventDefault(); resetDrop();
        if (!example.getState().busy) {clearTexturePick(); panelOpen.files = true; mobilePanel = 'files'; void run(() => example.openDrop(event.dataTransfer));}
    }, {signal});
    const resize = new ResizeObserver(() => {renderLayout(); resizeScene();}); resize.observe(workbench); resize.observe(stage);
    const textureResize = new ResizeObserver(renderTexturePick); textureResize.observe(find('[data-lv-textures]'));
    const statusResize = new ResizeObserver(updateStatusTitle); statusResize.observe(statusMessage);
    statusMessage.addEventListener('pointerenter', updateStatusTitle, {signal});
    const messageScrollKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
    for(const node of [statusMessage, errorMessage]) node.addEventListener('keydown', event => {
        // 긴 안내 문구에 초점이 있을 때 브라우저의 스크롤 키가 지도까지 전달되지 않게 합니다.
        if(node.tabIndex === 0 && messageScrollKeys.includes(event.key)) event.stopPropagation();
    }, {signal});
    const unsubscribe = example.subscribe(render); render();
    resizeScene();
    return () => {
        texturePick = undefined;
        textureDrag = undefined;
        clearTimeout(textureTimer);
        clearTimeout(statusTimer);
        controller.abort(); resize.disconnect(); textureResize.disconnect(); statusResize.disconnect(); unsubscribe();
        if(modelChoice.open) modelChoice.close();
        if(outputDialog.open) outputDialog.close();
        statusMessage.removeAttribute('title');
        statusMessage.removeAttribute('tabindex');
        cleanupEnvironment();
        for(const caption of addedToolLabels) caption.remove();
        heightFeedbackHome.append(heightFeedback);
        endAxisDrag();
        axisControl?.removeEventListener('start', startGuideInteraction);
        axisControl?.removeEventListener('change', foldGuideAfterInteraction);
        axisControl?.removeEventListener('end', endGuideInteraction);
        axisControl?.removeEventListener('change', updateAxis);
        axisControl?.removeEventListener('change', queueHeightRead);
        clearHeightPointer();
        if(indicatorFrame !== undefined) cancelAnimationFrame(indicatorFrame);
        if (resizeFrame !== undefined) cancelAnimationFrame(resizeFrame);
        for (const {node, marker} of displaced.reverse()) if (marker.parentNode) marker.replaceWith(node);
        if (previousLayout === null) viewer.removeAttribute('data-lv-layout'); else viewer.setAttribute('data-lv-layout', previousLayout);
        if (context.app?.resize && !context.app.isDisposed?.()) context.app.resize();
    };
}

const GRID_CELL_SIZE = 1, GRID_MAJOR_INTERVAL = 5;

/** @param {typeof import('three')} THREE 현재 SDK @param {object} colors 예제 테마 @returns {import('three').ShaderMaterial} 화면 픽셀 굵기로 XY 눈금을 그리는 재질 */
function createGridMaterial(THREE, colors) {
    return new THREE.ShaderMaterial({
        uniforms: {
            cellSize: {value: GRID_CELL_SIZE}, majorInterval: {value: GRID_MAJOR_INTERVAL},
            lineColor: {value: new THREE.Color()}, xColor: {value: new THREE.Color(colors.x || '#ec737d')},
            yColor: {value: new THREE.Color(colors.y || '#45bc94')}
        },
        // 배경 직후의 불투명 렌더 목록에서 선 색만 합성합니다. 도형과 타일은 그 위에 각자의 깊이로 그려집니다.
        transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor,
        depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
        vertexShader: `
            varying vec2 gridPosition;
            void main() {
                gridPosition = position.xy;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            uniform float cellSize, majorInterval;
            uniform vec3 lineColor, xColor, yColor;
            varying vec2 gridPosition;
            float gridLine(float spacing, vec2 unitsPerPixel, float halfWidth) {
                vec2 offset = abs(fract(gridPosition / spacing + 0.5) - 0.5) * spacing / unitsPerPixel;
                return 1.0 - smoothstep(halfWidth - 0.5, halfWidth + 0.5, min(offset.x, offset.y));
            }
            void main() {
                vec2 unitsPerPixel = max(fwidth(gridPosition), vec2(0.000001));
                // 한 칸이 몇 픽셀보다 작아질 때만 다음 다섯 칸 눈금으로 부드럽게 전환합니다.
                float lod = max(0.0, log(max(unitsPerPixel.x, unitsPerPixel.y) * 6.0 / cellSize) / log(majorInterval));
                float spacing = cellSize * pow(majorInterval, floor(lod));
                float fade = fract(lod);
                float minor = gridLine(spacing, unitsPerPixel, 0.5) * 0.38 * (1.0 - fade);
                float major = gridLine(spacing * majorInterval, unitsPerPixel, mix(0.85, 0.5, fade)) * mix(0.66, 0.38, fade);
                float coarse = gridLine(spacing * majorInterval * majorInterval, unitsPerPixel, 0.85) * 0.66;
                vec2 axes = 1.0 - smoothstep(vec2(0.6), vec2(1.6), abs(gridPosition) / unitsPerPixel);
                float axis = max(axes.x, axes.y);
                float alpha = max(max(minor, max(major, coarse)), axis * 0.9);
                if (alpha <= 0.0) discard;
                vec3 color = mix(lineColor, axes.y >= axes.x ? xColor : yColor, axis);
                gl_FragColor = vec4(color, alpha);
                #include <colorspace_fragment>
            }`
    });
}

/**
 * 예제의 장면 환경을 관리합니다.
 * @param {GeOnDTExampleContext['app']} app 공식 예제 앱
 * @param {typeof import('three')} THREE 현재 SDK의 Three.js
 * @param {{target: import('three').Vector3, tween?: object}} controls 격자 배치에 사용할 카메라 중심과 초기 이동 상태
 * @param {{line?: string, dark?: string, x?: string, y?: string}} [gridColors] 기존 예제 테마의 격자 색상
 * @returns {object} 설정 상태와 이미지·수명 관리 동작
 */
export function createEnvironmentSettings(app, THREE, controls, gridColors = {}) {
    const scene = app.getScene(), key = 'viewer-environment-' + crypto.randomUUID();
    const original = {background: scene.background, environment: scene.environment, fog: scene.fog};
    const defaults = {background: 'default', backgroundColor: original.background?.isColor ? '#' + original.background.getHexString() : '#8bb8cf',
        environment: 'default', fog: 'none', fogColor: '#8bb8cf', fogNear: 0, fogFar: 1000, fogDensity: 0.002, grid: true};
    let state = {...defaults}, backgroundColor = new THREE.Color(defaults.backgroundColor), fog, disposed = false;
    let grid, gridTarget, gridBounds, fogMeshes = [];
    let followInitialTarget = Boolean(controls.tween);
    // 그룹 순서가 개별 메시의 renderOrder보다 우선하므로 격자를 별도 그룹에서 가장 먼저 그립니다.
    const gridGroup = new THREE.Group();
    gridGroup.renderOrder = -Infinity;
    const borrowedFog = new Map(), fogPrograms = new Set();
    const images = {background: null, environment: null}, pending = new Map();

    /** @returns {void} 예제 소유 격자의 기하·재질만 해제합니다. */
    function clearGrid() {
        if (!grid) return;
        const previous = grid;
        grid = undefined;
        previous.removeFromParent();
        gridGroup.removeFromParent();
        // SDK가 화면을 먼저 종료하면 격자의 자원 참조가 이미 비워질 수 있습니다.
        previous.geometry?.dispose(); previous.material?.dispose();
    }

    /** @returns {void} 단색 배경에서는 밝기에 맞는 선색을 사용해 격자가 묻히지 않게 합니다. */
    function updateGridAppearance() {
        if (!grid) return;
        const background = state.background === 'color' ? backgroundColor : state.background === 'default' ? original.background : null;
        const light = !background?.isColor || background.r * 0.2126 + background.g * 0.7152 + background.b * 0.0722 < 0.25;
        if (grid.userData.lightLines === light) return;
        grid.userData.lightLines = light;
        grid.material.uniforms.lineColor.value.set(light ? (gridColors.line || '#b7d6e2') : (gridColors.dark || '#355465'));
    }

/** @returns {boolean} 격자의 배치나 표시가 달라졌는지 여부 */
    function rebuildGrid() {
        if (!state.grid || disposed || gridBounds === null) {
            const changed = Boolean(grid); clearGrid(); return changed;
        }
        const bounds = gridBounds;
        const center = bounds ? bounds.getCenter(new THREE.Vector3()) : controls.target;
        const size = bounds ? bounds.getSize(new THREE.Vector3()) : new THREE.Vector3(100, 100, 100);
        // X·Y 각각 한 구획의 여백을 두고 경계까지 필요한 칸 수를 계산합니다.
        const section = GRID_CELL_SIZE * GRID_MAJOR_INTERVAL;
        const gridLength = span => (Math.ceil(span / (2 * section)) + 1) * 2 * section;
        const width = gridLength(size.x), height = gridLength(size.y), z = bounds?.min.z ?? center.z;
        if (grid?.geometry?.parameters.width === width && grid.geometry.parameters.height === height) {
            if (grid.position.x === center.x && grid.position.y === center.y && grid.position.z === z) return false;
            grid.position.set(center.x, center.y, z);
            return true;
        }
        clearGrid();
        grid = new THREE.Mesh(new THREE.PlaneGeometry(width, height), createGridMaterial(THREE, gridColors));
        grid.name = '3DViewer 바닥 격자'; grid.userData.quickFileInspectorMarker = true;
        grid.position.set(center.x, center.y, z);
        grid.raycast = () => {}; updateGridAppearance();
        gridGroup.add(grid); scene.add(gridGroup);
        return true;
    }

    /** @returns {void} 렌더러의 기본 환경 처리 뒤 현재 선택만 덮어씁니다. */
    function apply() {
        if (disposed) return;
        if (state.background === 'color') scene.background = backgroundColor;
        else if (state.background !== 'default') {
            const texture = images.background;
            if (texture) texture.mapping = state.background === 'equirect' ? THREE.EquirectangularReflectionMapping : THREE.UVMapping;
            scene.background = texture || original.background;
        }
        scene.environment = state.environment === 'default' ? original.environment : state.environment === 'none' ? null : images.environment;
        scene.fog = fog || null;
    }

    /** @returns {void} 렌더 중에만 빌린 재질의 안개 플래그를 원래대로 돌립니다. */
    function restoreFogMaterials() {
        for (const [material, originalFog] of borrowedFog) material.fog = originalFog;
        borrowedFog.clear();
    }

    /** @returns {void} 안개 사용을 끝낸 재질은 다음 그리기에 원래 셰이더를 선택하게 합니다. */
    function invalidateFogPrograms() {
        for (const material of fogPrograms) material.needsUpdate = true;
        fogPrograms.clear();
    }

    /** @returns {void} 원본 재질 참조를 유지하고 현재 그리기에서만 SDK의 안개 제외 플래그를 보정합니다. */
    function beforeRender() {
        // 최초 홈 이동의 마지막 프레임까지 빈 장면의 격자 위치를 맞춥니다.
        if (followInitialTarget) {
            if (grid && !gridBounds) grid.position.copy(controls.target);
            followInitialTarget = Boolean(controls.tween);
        }
        restoreFogMaterials(); apply();
        if (!fog) {invalidateFogPrograms(); return;}
        for (const mesh of fogMeshes) for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
            if (!material || material.fog !== false) continue;
            borrowedFog.set(material, material.fog); material.fog = true;
            if (!fogPrograms.has(material)) {material.needsUpdate = true; fogPrograms.add(material);}
        }
    }

    /** @returns {void} 모델 교체·안개 시작 시에만 적용할 메시를 모아 매 프레임 장면 순회를 피합니다. */
    function collectFogMeshes() {
        fogMeshes = [];
        gridTarget?.traverse(object => {if (object.isMesh && !object.userData.quickFileInspectorMarker) fogMeshes.push(object);});
    }

    /**
     * 숫자와 모드를 검사하여 화면 설정과 다음 그리기에 반영합니다.
     * @param {object} values 변경할 설정
     * @returns {void}
     * @throws {Error} 지원하지 않는 모드나 유효하지 않은 설정값을 전달한 경우
     */
    function update(values) {
        if (disposed) return;
        const next = {...state, ...values};
        if (!['default', 'color', 'texture', 'equirect'].includes(next.background)
            || !['default', 'equirect', 'none'].includes(next.environment) || !['none', 'linear', 'exponential'].includes(next.fog)) throw new Error('지원하지 않는 환경 설정입니다.');
        if (![next.backgroundColor, next.fogColor].every(value => /^#[\da-f]{6}$/i.test(value))) throw new Error('색상은 올바른 6자리 색상값이어야 합니다.');
        if (![next.fogNear, next.fogFar, next.fogDensity].every(Number.isFinite) || next.fogNear < 0 || next.fogFar <= next.fogNear || next.fogDensity < 0) throw new Error('안개 끝 거리는 시작 거리보다 커야 하며 밀도는 0 이상이어야 합니다.');
        if (typeof next.grid !== 'boolean') throw new Error('격자 표시 여부를 확인해주세요.');
        const gridChanged = state.grid !== next.grid, fogStarted = state.fog === 'none' && next.fog !== 'none';
        state = next; backgroundColor.set(state.backgroundColor);
        fog = state.fog === 'linear' ? new THREE.Fog(state.fogColor, state.fogNear, state.fogFar)
            : state.fog === 'exponential' ? new THREE.FogExp2(state.fogColor, state.fogDensity) : null;
        if (state.background === 'default') scene.background = original.background;
        if (gridChanged) rebuildGrid();
        if (fogStarted) collectFogMeshes();
        updateGridAppearance();
        apply(); app.setUpdateDate();
    }

    /**
     * 선택이 바뀌거나 종료되면 진행 중 이미지의 소유권을 즉시 반납합니다.
     * @param {'background'|'environment'} slot 이미지 용도
     * @returns {void}
     */
    function cancelImage(slot) {
        const request = pending.get(slot); if (!request) return;
        pending.delete(slot); URL.revokeObjectURL(request.url); request.texture?.dispose(); request.resolve(false);
    }

    /**
     * 로컬 색상 이미지를 읽고 늦게 도착한 이전 요청은 적용하지 않습니다.
     * @param {'background'|'environment'} slot 이미지 용도
     * @param {File} file 선택 이미지
     * @returns {Promise<boolean>} 현재 요청을 적용했는지 여부
     */
    function loadImage(slot, file) {
        if (disposed) return Promise.resolve(false);
        if (!['background', 'environment'].includes(slot) || !/\.(png|jpe?g|webp)$/i.test(file?.name || '')) return Promise.reject(new Error('PNG, JPEG, WebP 이미지를 선택해주세요.'));
        cancelImage(slot);
        const url = URL.createObjectURL(file);
        return new Promise((resolve, reject) => {
            const request = {url, resolve, texture: null}; pending.set(slot, request);
            try {request.texture = new THREE.TextureLoader().load(url, texture => {
                if (disposed || pending.get(slot) !== request) return;
                pending.delete(slot); URL.revokeObjectURL(url);
                texture.colorSpace = THREE.SRGBColorSpace;
                texture.mapping = slot === 'environment' || state.background === 'equirect' ? THREE.EquirectangularReflectionMapping : THREE.UVMapping;
                const previous = images[slot]; images[slot] = texture; apply(); previous?.dispose(); app.setUpdateDate(); resolve(true);
            }, undefined, () => {
                if (disposed || pending.get(slot) !== request) return;
                pending.delete(slot); URL.revokeObjectURL(url); request.texture?.dispose(); reject(new Error('이미지를 읽지 못했습니다. 파일을 확인해주세요.'));
            });} catch (error) {pending.delete(slot); URL.revokeObjectURL(url); reject(error);}
        });
    }

    /** @param {boolean} [showDefaultGrid=true] 기본 격자를 다시 그릴지 여부 @returns {void} 기본 환경과 소유 리소스를 정리합니다. */
    function reset(showDefaultGrid = true) {
        if (disposed) return;
        cancelImage('background'); cancelImage('environment');
        const textures = Object.values(images); images.background = null; images.environment = null;
        state = {...defaults}; fog = null; scene.background = original.background; scene.environment = original.environment; scene.fog = original.fog;
        restoreFogMaterials(); invalidateFogPrograms();
        if (showDefaultGrid) rebuildGrid(); else clearGrid();
        backgroundColor.set(state.backgroundColor); for (const texture of textures) texture?.dispose(); app.setUpdateDate();
    }

    app.setRenderBefore(key, beforeRender); app.setRenderAfter(key, restoreFogMaterials);
    rebuildGrid(); app.setUpdateDate();
    return {getState: () => ({...state}), update, loadImage, reset,
        /** @param {import('three').Object3D | undefined} object 표시 객체 @param {object | null} [extent] 월드 경계 또는 경계가 아직 준비되지 않은 경우 null @returns {void} */
        setGridTarget(object, extent) {
            if (disposed) return;
            if (extent === undefined && object && object !== gridTarget) {
                object.updateWorldMatrix(true, true);
                extent = new THREE.Box3().setFromObject(object);
            }
            const valid = extent?.min && extent?.max && ['x', 'y', 'z'].every(axis => Number.isFinite(extent.min[axis]) && Number.isFinite(extent.max[axis]) && extent.min[axis] <= extent.max[axis]);
            const nextBounds = valid ? extent : extent === null ? null : undefined;
            const sameExtent = valid ? gridBounds?.min.equals(extent.min) && gridBounds.max.equals(extent.max) : gridBounds === nextBounds;
            if (gridTarget === object && sameExtent) return;
            if (gridTarget !== object){
                restoreFogMaterials(); invalidateFogPrograms();
                gridTarget = object; collectFogMeshes();
            }
            gridBounds = valid ? new THREE.Box3().copy(extent) : nextBounds;
            if (rebuildGrid()) app.setUpdateDate();
        },
        dispose() {
            if (disposed) return;
            reset(false); disposed = true; app.removeRenderBefore(key); app.removeRenderAfter(key);
            gridTarget = undefined; fogMeshes = [];
        }};
}

/**
 * 우측 하단 도구에 환경설정 버튼과 위로 열리는 패널을 연결합니다.
 * @param {GeOnDTExampleContext} context 공통 예제 런타임
 * @param {{subscribe: (listener: (state: object) => void) => () => void, getState: () => object, getDisplayRoot: (id: string) => import('three').Object3D | undefined, getGridBounds: (id: string) => import('three').Box3 | undefined, getCameraControls: () => Parameters<typeof createEnvironmentSettings>[2]}} example 카메라 컨트롤러와 선택한 장면 정보
 * @returns {() => void} 장면·이미지·이벤트를 원래대로 정리하는 함수
 */
export function initializeEnvironment(context, example) {
    const root = context.elements.root, workbench = root.querySelector('[data-lv-workbench]');
    const theme = getComputedStyle(workbench);
    const settings = createEnvironmentSettings(context.app, GeOnDT.THREE, example.getCameraControls(), {
        line: theme.getPropertyValue('--theme-muted').trim(), dark: theme.getPropertyValue('--theme-panel-solid').trim(),
        x: theme.getPropertyValue('--lv-axis-x-shade').trim(), y: theme.getPropertyValue('--lv-axis-y-shade').trim()});
    const previousTone = workbench.getAttribute('data-lv-background-tone'), defaultBackgroundColor = settings.getState().backgroundColor, toneColor = new GeOnDT.THREE.Color();
    const controller = new AbortController(), signal = controller.signal;
    const host = document.createElement('div'); host.className = 'lv-environment-tools';
    host.innerHTML = `
        <button class="lv-button lv-environment-toggle" type="button" data-lv-environment-toggle aria-label="환경설정 열기" title="환경설정" aria-controls="lv-environment-panel" aria-expanded="false">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 3-.6 2.3-2 .9L4.8 6l-2 3.5 1.6 1.7v1.6l-1.6 1.7 2 3.5 2.1-.2 2 .9.6 2.3h5l.6-2.3 2-.9 2.1.2 2-3.5-1.6-1.7v-1.6l1.6-1.7-2-3.5-2.1.2-2-.9-.6-2.3Z"/><circle cx="12" cy="12" r="3.2"/></svg>
        </button>
        <section class="lv-environment-panel glass-panel" id="lv-environment-panel" role="dialog" aria-labelledby="lv-environment-heading" hidden>
            <header class="lv-environment-header"><h3 id="lv-environment-heading">환경설정</h3><button class="lv-button lv-quiet" type="button" data-lv-environment-close aria-label="환경설정 닫기">닫기</button></header>
            <div class="lv-environment-body">
                <div class="lv-environment-row"><label for="lv-background-mode">배경</label><div class="lv-environment-controls"><select class="lv-select" id="lv-background-mode" data-lv-env-key="background"><option value="default">기본값</option><option value="color">단색</option><option value="texture">이미지</option><option value="equirect">파노라마</option></select><input type="color" data-lv-env-key="backgroundColor" data-lv-env-field="backgroundColor" aria-label="배경 색상" hidden></div></div>
                <div class="lv-environment-image" data-lv-env-image="background" hidden><button class="lv-button" type="button" data-lv-env-open="background">배경 이미지 열기</button><input type="file" accept=".png,.jpg,.jpeg,.webp" data-lv-env-file="background" hidden><span data-lv-env-filename="background">선택한 이미지 없음</span></div>
                <label class="lv-environment-row" for="lv-environment-mode">환경<select class="lv-select" id="lv-environment-mode" data-lv-env-key="environment"><option value="default">기본값</option><option value="equirect">파노라마</option><option value="none">없음</option></select></label>
                <div class="lv-environment-image" data-lv-env-image="environment" hidden><button class="lv-button" type="button" data-lv-env-open="environment">환경 이미지 열기</button><input type="file" accept=".png,.jpg,.jpeg,.webp" data-lv-env-file="environment" hidden><span data-lv-env-filename="environment">선택한 이미지 없음</span></div>
                <p class="lv-note" data-lv-env-image-note hidden>PNG, JPEG, WebP를 엽니다. 파노라마는 가로 2:세로 1 이미지가 적합합니다.</p>
                <div class="lv-environment-row"><label for="lv-fog-mode">안개</label><div class="lv-environment-controls"><select class="lv-select" id="lv-fog-mode" data-lv-env-key="fog"><option value="none">없음</option><option value="linear">선형</option><option value="exponential">지수형</option></select><input type="color" data-lv-env-key="fogColor" data-lv-env-field="fogColor" aria-label="안개 색상" hidden></div></div>
                <div class="lv-environment-row" data-lv-env-field="fogRange" hidden><span>거리</span><div class="lv-environment-range"><label>시작<input class="lv-input" type="number" min="0" step="any" data-lv-env-key="fogNear" aria-label="안개 시작 거리"></label><label>끝<input class="lv-input" type="number" min="0" step="any" data-lv-env-key="fogFar" aria-label="안개 끝 거리"></label></div></div>
                <label class="lv-environment-row" data-lv-env-field="fogDensity" hidden>밀도<input class="lv-input" type="number" min="0" step="0.001" data-lv-env-key="fogDensity" aria-label="안개 밀도"></label>
                <label class="lv-environment-row lv-environment-grid">격자 표시<span><input type="checkbox" role="switch" data-lv-env-key="grid" aria-label="격자 표시"><output data-lv-env-grid-state></output></span></label>
                <p class="lv-note lv-environment-message" role="status" aria-live="polite" data-lv-environment-message></p>
                <button class="lv-button" type="button" data-lv-environment-reset>기본값으로 초기화</button>
            </div>
        </section>`;
    const anchor = workbench.querySelector('.map-tools'); (anchor || workbench).append(host);
    if (!anchor) host.classList.add('lv-environment-standalone');
    const find = selector => host.querySelector(selector), toggle = find('[data-lv-environment-toggle]'), panel = find('[role="dialog"]');
    const message = find('[data-lv-environment-message]');

    /** @returns {void} 현재 모드에 필요한 입력만 표시합니다. */
    function render() {
        const state = settings.getState();
        toneColor.set(state.background === 'color' ? state.backgroundColor : defaultBackgroundColor);
        const dark = ['default', 'color'].includes(state.background) && toneColor.r * 0.2126 + toneColor.g * 0.7152 + toneColor.b * 0.0722 <= 0.25;
        workbench.dataset.lvBackgroundTone = dark ? 'dark' : 'light';
        for (const input of host.querySelectorAll('[data-lv-env-key]')) {
            if (input.type === 'checkbox') input.checked = state[input.dataset.lvEnvKey];
            else if (document.activeElement !== input) input.value = String(state[input.dataset.lvEnvKey]);
        }
        find('[data-lv-env-grid-state]').textContent = state.grid ? 'ON' : 'OFF';
        for (const field of host.querySelectorAll('[data-lv-env-field]')) {
            const key = field.dataset.lvEnvField;
            field.hidden = key === 'backgroundColor' ? state.background !== 'color' : key === 'fogColor' ? state.fog === 'none' : key === 'fogDensity' ? state.fog !== 'exponential' : state.fog !== 'linear';
        }
        find('[data-lv-env-image="background"]').hidden = !['texture', 'equirect'].includes(state.background);
        find('[data-lv-env-image="environment"]').hidden = state.environment !== 'equirect';
        find('[data-lv-env-image-note]').hidden = !['texture', 'equirect'].includes(state.background) && state.environment !== 'equirect';
    }

    /**
     * 패널과 버튼 상태를 함께 변경하고 키보드 초점을 복원합니다.
     * @param {boolean} open 열기 여부
     * @param {boolean} [focus=true] 초점 이동 여부
     * @returns {void}
     */
    function setOpen(open, focus = true) {
        panel.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', '환경설정 ' + (open ? '닫기' : '열기'));
        if (focus) (open ? find('[data-lv-env-key]') : toggle).focus();
    }

    /**
     * 값 검증 실패는 입력 옆에 남기고 유효한 설정만 반영합니다.
     * @param {HTMLInputElement | HTMLSelectElement} input 수정한 입력
     * @returns {void}
     */
    function changeValue(input) {
        if (input.disabled) return;
        const key = input.dataset.lvEnvKey;
        const numeric = input.type === 'number' || input.type === 'range';
        try {settings.update({[key]: input.type === 'checkbox' ? input.checked : numeric ? input.valueAsNumber : input.value}); input.removeAttribute('aria-invalid'); message.textContent = ''; render();}
        catch (error) {input.setAttribute('aria-invalid', 'true'); message.textContent = error instanceof Error ? error.message : String(error);}
    }
    host.addEventListener('click', event => {
        const button = event.target.closest('button'); if (!button) return;
        if (button === toggle) setOpen(panel.hidden);
        else if (button.hasAttribute('data-lv-environment-close')) setOpen(false);
        else if (button.hasAttribute('data-lv-environment-reset')) {
            settings.reset(); for (const input of host.querySelectorAll('[aria-invalid]')) input.removeAttribute('aria-invalid');
            for (const label of host.querySelectorAll('[data-lv-env-filename]')) label.textContent = '선택한 이미지 없음';
            message.textContent = '기본 환경으로 초기화했습니다.'; render();
        } else if (button.dataset.lvEnvOpen) find('[data-lv-env-file="' + button.dataset.lvEnvOpen + '"]').click();
    }, {signal});
    host.addEventListener('change', async event => {
        const input = event.target;
        if (input.dataset.lvEnvKey && input.type !== 'range') changeValue(input);
        const slot = input.dataset.lvEnvFile, file = input.files?.[0]; if (!slot || !file) return;
        input.value = ''; message.textContent = file.name + ' 읽는 중…';
        try {
            if (await settings.loadImage(slot, file) && !signal.aborted) {find('[data-lv-env-filename="' + slot + '"]').textContent = file.name; message.textContent = '이미지를 적용했습니다.';}
        } catch (error) {if (!signal.aborted) message.textContent = error instanceof Error ? error.message : String(error);}
    }, {signal});
    host.addEventListener('input', event => {if (event.target.type === 'color') changeValue(event.target);}, {signal});
    document.addEventListener('keydown', event => {if (event.key === 'Escape' && !panel.hidden) {event.preventDefault(); setOpen(false);}}, {signal});
    document.addEventListener('pointerdown', event => {if (!panel.hidden && !host.contains(event.target)) setOpen(false, false);}, {signal});
    let gridRecordId;
    /** @param {object} state 현재 데이터 상태 @returns {void} 선택한 데이터의 고정 경계를 격자에 반영합니다. */
    function updateSelection(state) {
        if (state.busy) return;
        const visible = state.records.filter(record => record.visible && record.status === 'ready');
        const selected = visible.find(record => record.id === state.selectedRecordId)
            || visible.find(record => record.id === gridRecordId) || visible[0];
        gridRecordId = selected?.id;
        const object = selected && example.getDisplayRoot(selected.id);
        settings.setGridTarget(object, selected ? example.getDatasetGridBounds(selected.id) ?? null : undefined);
    }
    const unsubscribe = example.subscribe(updateSelection); updateSelection(example.getState()); render();
    return () => {
        controller.abort(); unsubscribe(); settings.dispose(); host.remove();
        if (previousTone === null) workbench.removeAttribute('data-lv-background-tone'); else workbench.setAttribute('data-lv-background-tone', previousTone);
    };
}
