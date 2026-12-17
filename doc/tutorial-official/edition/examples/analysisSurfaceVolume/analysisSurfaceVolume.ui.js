/**
 * 분석 설정·영역 입력·결과·시각화 조작을 연결합니다.
 *
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {object} example 예제 소유의 분석과 대상 레이어 동작
 * @returns {function(): void} 이벤트·입력 오버레이 정리 함수
 */
export function initializeUI(context, example) {
    const app = context.app;
    const analy = example.analysis;
    const $ = window.jQuery;
    if (typeof $ !== 'function')
        throw new Error('공통 jQuery가 준비되지 않았습니다.');
    const $root = $(context.elements.root);
    const subscriptions = [];
    const actionTemplate = context.elements.root.querySelector('template[data-surface-action-template]');
    let inputOverlay;
    let currentComputeId;
    let analysisLoadingCount = 0;
    let savedAnalysisParamString;
    let disposed = false;
    let preparing = false;
    let drawRequest = 0;
    /**
     * 예제가 등록한 분석 이벤트만 추적합니다.
     *
     *
     * @param {string} type 이벤트 종류
     * @param {function(object): void} callback 화면 갱신 함수
     */
    function listen(type, callback) {
        const key = analy.on(type, event => {
            if (!disposed)
                callback(event);
        });
        subscriptions.push({ type, key });
    }
    const SURFACE_VOLUME_EVENT = {
        DRAW_START: 'drawStart',
        DRAW_CHANGE: 'drawChange',
        DRAW_END: 'drawEnd',
        DRAW_CANCEL: 'drawCancel',
        AREA_ADD: 'areaAdd',
        AREA_UPDATE: 'areaUpdate',
        AREA_REMOVE: 'areaRemove',
        COMPUTE_START: 'computeStart',
        PROGRESS: 'progress',
        COMPLETE: 'complete',
        WARNING: 'warning',
        ERROR: 'error',
        CANCEL: 'cancel'
    };
    const SURFACE_VOLUME_REFERENCE_TYPE = {
        CONSTANT_HEIGHT: 'constant-height',
        LOWEST_HEIGHT: 'lowest-height',
        LOWEST_PLANE: 'lowest-plane',
        PLANE: 'plane',
        TERRAIN: 'terrain'
    };
    const SURFACE_VOLUME_TARGET_TYPE = {
        LAYER: 'layer',
        OBJECT3D: 'object3d',
        OBJECT_LIST: 'object-list',
        MODEL: 'model'
    };
    /**
     * 초기 설정을 분석 객체에 적용합니다.
     */
    function applyDefaultAnalysisOption() {
        analy.setAnalysisOption(createAnalysisOptionFromUI());
    }
    /**
     * 분석 이벤트를 패널 진행 상태와 결과에 연결합니다.
     */
    // @example-code:start surface.events
    function bindAnalysisEvents() {
        listen(SURFACE_VOLUME_EVENT.DRAW_START, function () {
            setAnalysisStatus('영역 입력 중');
            setProgress(0, '분석 영역의 꼭짓점을 입력하세요.');
        });
        listen(SURFACE_VOLUME_EVENT.DRAW_CHANGE, function (event) {
            const count = event.geoVertex?.length || 0;
            setProgress(0, '영역 입력 중 · 꼭짓점 ' + count + '개');
        });
        listen(SURFACE_VOLUME_EVENT.DRAW_END, function (event) {
            setAnalysisStatus('영역 입력 완료');
            setProgress(0, '분석 옵션을 확인한 뒤 분석을 실행하세요.');
            createInputOverlay({
                geoVertex: event.geoVertex || [],
                worldVertex: event.worldVertex || [],
                projected: event.area?.projected ?? 0,
                surface: event.area?.surface ?? 0
            });
        });
        listen(SURFACE_VOLUME_EVENT.DRAW_CANCEL, function () {
            removeInputOverlay();
            setAnalysisStatus('입력 취소');
            setProgress(0, '영역 입력이 취소되었습니다.');
        });
        listen(SURFACE_VOLUME_EVENT.COMPUTE_START, function (event) {
            beginAnalysisLoading();
            currentComputeId = event.id;
            setAnalysisStatus('분석 중');
            setProgress(0, '분석 데이터를 준비하고 있습니다.');
            clearAnalysisWarning();
        });
        listen(SURFACE_VOLUME_EVENT.PROGRESS, function (event) {
            const ratio = clamp01(event.ratio);
            const message = event.message || getPhaseMessage(event.phase);
            setProgress(ratio, message);
        });
        listen(SURFACE_VOLUME_EVENT.COMPLETE, function (event) {
            endAnalysisLoading();
            currentComputeId = undefined;
            window.toggleExamplePanel('surface-volume-results', true);
            setAnalysisStatus('분석 완료');
            setProgress(1, '표면 체적 분석이 완료되었습니다.');
            printSurfaceVolumeList();
            printSurfaceVolumeResult(event.result);
        });
        listen(SURFACE_VOLUME_EVENT.WARNING, function (event) {
            setAnalysisWarning(event.message || '분석 결과를 확인해야 합니다.');
        });
        listen(SURFACE_VOLUME_EVENT.ERROR, function (event) {
            endAnalysisLoading();
            currentComputeId = undefined;
            setAnalysisStatus('오류');
            setAnalysisWarning(event.message ||
                event.error?.message ||
                '표면 체적 분석 중 오류가 발생했습니다.');
            console.error('표면 체적 분석 오류:', event.error || event);
        });
        listen(SURFACE_VOLUME_EVENT.CANCEL, function () {
            endAnalysisLoading();
            currentComputeId = undefined;
            setAnalysisStatus('분석 취소');
            setProgress(0, '분석이 취소되었습니다.');
        });
    }
    // @example-code:end surface.events
    /** 계산 중에도 취소 버튼을 사용할 수 있도록 패널의 작업 상태만 갱신합니다. */
    function beginAnalysisLoading() {
        analysisLoadingCount++;
        $root.find('.btn-start-draw, .btn-volume-update, .btn-load-analysis').prop('disabled', true);
        $root.find('.btn-cancel-compute').prop('disabled', false);
    }
    /** 모든 계산이 끝나면 작업 버튼을 다시 사용할 수 있게 합니다. */
    function endAnalysisLoading() {
        analysisLoadingCount = Math.max(0, analysisLoadingCount - 1);
        if (!analysisLoadingCount && !disposed) {
            $root.find('.btn-start-draw, .btn-volume-update, .btn-load-analysis').prop('disabled', false);
            $root.find('.btn-cancel-compute').prop('disabled', true);
        }
    }
    /**
     * 정적 버튼과 동적 영역 목록의 조작을 연결합니다.
     */
    function bindAnalysisUIEvents() {
        $root.on('change.surfaceVolumeExample', 'input[name="mode"]', function (event) {
            changeAnalysisMode(event.target.value);
        });
        // @example-code:start surface.draw
        $('.btn-start-draw').on('click.surfaceVolumeExample', async function () {
            if (preparing)
                return;
            preparing = true;
            const request = ++drawRequest;
            try {
                applyAnalysisInputToAnalyzer();
                await example.prepareTarget(analy.getTarget());
                if (disposed || request !== drawRequest)
                    return;
                activateSurfaceVolumeMode();
                analy.startDraw({
                    minVertexCount: 3,
                    closeOnDoubleClick: true
                });
            }
            catch (error) {
                setAnalysisWarning(error.message);
            }
            finally {
                preparing = false;
            }
        });
        // @example-code:end surface.draw
        $('.btn-stop-draw').on('click.surfaceVolumeExample', function () {
            drawRequest++;
            // @example-code:start surface.draw-stop
            analy.stopDraw();
            // @example-code:end surface.draw-stop
            setAnalysisStatus('그리기 종료');
            setProgress(0, '영역 입력이 종료되었습니다.');
        });
        $('.btn-cancel-compute').on('click.surfaceVolumeExample', function () {
            // @example-code:start surface.compute-cancel
            analy.cancelCompute(currentComputeId);
            // @example-code:end surface.compute-cancel
        });
        $('.btn-remove-all').on('click.surfaceVolumeExample', function () {
            drawRequest++;
            removeInputOverlay();
            // @example-code:start surface.reset
            analy.clear({
                areas: true,
                drawing: true,
                visualization: true,
                cache: false
            });
            // @example-code:end surface.reset
            clearSurfaceVolumeResult();
            printSurfaceVolumeList();
            setAnalysisStatus('초기화');
            setProgress(0, '모든 분석 영역을 제거했습니다.');
        });
        $('.btn-save-analysis').on('click.surfaceVolumeExample', saveAnalysisParam);
        $('.btn-load-analysis').on('click.surfaceVolumeExample', loadAnalysisParam);
        $root.on('click.surfaceVolumeExample', '.btn-volume-update', updateVolumeArea);
        $root.on('click.surfaceVolumeExample', '.btn-volume-show-result', showVolumeAreaResult);
        $root.on('click.surfaceVolumeExample', '.surface-volume-tab', switchVolumeItemTab);
        $root.on('click.surfaceVolumeExample', '.btn-volume-visual-toggle', toggleVisualization);
        $root.on('click.surfaceVolumeExample', '.btn-volume-hide-visuals', hideAreaVisualizations);
        $root.on('click.surfaceVolumeExample', '.btn-volume-show-visuals', showAreaVisualizations);
        $root.on('click.surfaceVolumeExample', '.btn-volume-remove-visuals', removeAreaVisualizations);
        $root.on('click.surfaceVolumeExample', '.btn-volume-remove', removeVolumeArea);
    }
    /**
     * 분석 모드를 전환하고 대기 중인 그리기 요청을 무효화합니다.
     *
     * @param {string} mode 선택한 모드
     */
    // @example-code:start surface.mode
    function changeAnalysisMode(mode) {
        drawRequest++;
        removeInputOverlay();
        analy?.stopDraw?.();
        analy?.deactive?.();
        if (mode === 'surfaceVolume') {
            analy.active();
            setAnalysisStatus('분석모드 활성');
            return;
        }
        if (mode === 'reset') {
            analy.clear({
                areas: true,
                drawing: true,
                visualization: true,
                cache: true
            });
            clearSurfaceVolumeResult();
            printSurfaceVolumeList();
            setAnalysisStatus('초기화');
            setProgress(0, '전체 분석 내용이 초기화되었습니다.');
            $('input[name="mode"][value="pan"]')
                .prop('checked', true);
            return;
        }
        app.setPanMode?.();
        setAnalysisStatus('대기');
    }
    // @example-code:end surface.mode
    /**
     * 체적 분석 입력 모드를 활성화합니다.
     */
    function activateSurfaceVolumeMode() {
        $('input[name="mode"][value="surfaceVolume"]')
            .prop('checked', true);
        analy.active();
    }
    /**
     * 화면 입력을 검증하고 분석 설정을 적용합니다.
     *
     * @throws {Error} 대상·기준면·숫자 입력이 올바르지 않은 경우
     */
    // @example-code:start surface.apply-settings
    function applyAnalysisInputToAnalyzer() {
        const target = createTargetOption();
        const referenceSurface = createReferenceOption();
        const option = createAnalysisOptionFromUI();
        analy.setTarget(target);
        analy.setReferenceSurface(referenceSurface);
        analy.setAnalysisOption(option);
    }
    // @example-code:end surface.apply-settings
    /**
     * 현재 화면에서 분석 대상을 구성합니다.
     *
     * @returns {SurfaceVolumeTargetOption} 분석 대상
     * @throws {Error} 레이어 이름 또는 외부 Object3D가 없는 경우
     */
    // @example-code:start surface.target-options
    function createTargetOption() {
        const type = $('#targetType').val();
        if (type === SURFACE_VOLUME_TARGET_TYPE.OBJECT3D) {
            if (!window.surfaceVolumeTarget?.isObject3D) {
                throw new Error('window.surfaceVolumeTarget에 분석 대상 Mesh 또는 Group을 할당해야 합니다.');
            }
            return {
                type: SURFACE_VOLUME_TARGET_TYPE.OBJECT3D,
                object: window.surfaceVolumeTarget,
                targetKey: $('#targetLayerName').val() || 'surfaceVolumeTarget'
            };
        }
        const layerName = String($('#targetLayerName').val() || '').trim();
        if (!layerName) {
            throw new Error('분석 대상 레이어 이름을 입력해야 합니다.');
        }
        return {
            type: SURFACE_VOLUME_TARGET_TYPE.LAYER,
            layerName: layerName
        };
    }
    // @example-code:end surface.target-options
    /**
     * 현재 화면에서 기준면을 구성합니다.
     *
     * @returns {SurfaceVolumeReferenceOption} 기준면
     * @throws {Error} 기준 고도 또는 레이어 이름이 올바르지 않은 경우
     */
    // @example-code:start surface.reference-options
    function createReferenceOption() {
        const type = $('#referenceType').val();
        if (type === SURFACE_VOLUME_REFERENCE_TYPE.CONSTANT_HEIGHT) {
            return {
                type: SURFACE_VOLUME_REFERENCE_TYPE.CONSTANT_HEIGHT,
                height: parseFiniteNumber($('#referenceHeight').val(), 0)
            };
        }
        if (type === SURFACE_VOLUME_REFERENCE_TYPE.LOWEST_HEIGHT || type === SURFACE_VOLUME_REFERENCE_TYPE.LOWEST_PLANE) {
            return {
                type: SURFACE_VOLUME_REFERENCE_TYPE.LOWEST_HEIGHT
            };
        }
        const layerName = String($('#referenceLayerName').val() || '').trim();
        if (!layerName) {
            throw new Error('기준면 레이어 이름을 입력해야 합니다.');
        }
        return {
            type: type,
            layerName: layerName
        };
    }
    // @example-code:end surface.reference-options
    /**
     * 계산 품질과 시각화 입력을 검증합니다.
     *
     * @returns {object} 분석 설정
     * @throws {Error} 숫자 입력이 허용 범위를 벗어난 경우
     */
    // @example-code:start surface.options
    function createAnalysisOptionFromUI() {
        return {
            resolution: parsePositiveNumber($('#resolution').val(), 0.5),
            maxGridCount: Math.max(10, Math.floor(parsePositiveNumber($('#maxGridCount').val(), 200000))),
            heightTolerance: Math.max(0, parseFiniteNumber($('#heightTolerance').val(), 0.02)),
            /*
             * 현재 Surface 선택은 후보 점수 조합을 사용하지 않습니다.
             *
             * 각 XY에서 기준면을 시작점으로 +Z / -Z 양방향을 검사하고,
             * 기준면과 더 가까운 Surface를 먼저 선택합니다.
             *
             * surfaceSampling은 선택된 Surface의 유효성을 검증하는 용도로만 사용합니다.
             * - minFaceUpDot: 개별 Ray Hit가 지나치게 수직인 Face인지 검사
             * - minSurfaceUpDot: 최종 세 corner가 만든 Triangle의 수평성 검사
             * - rejectInvalidSurface: 비정상 Triangle을 invalid 처리할지 여부
             */
            surfaceSampling: {
                minFaceUpDot: clamp01($('#surfaceMinFaceUpDot').val()),
                minSurfaceUpDot: clamp01($('#surfaceMinUpDot').val()),
                rejectInvalidSurface: $('#surfaceRejectInvalid').prop('checked')
            },
            visualization: {
                // 기존 show* 옵션은 하위 호환을 위해 유지하고,
                // 실제 개별 스타일은 boundary/grid/heatmap/verticalLines/reference에 저장합니다.
                showBoundary: $('#showBoundary').prop('checked'),
                showGrid: $('#showGrid').prop('checked'),
                showCutFillMap: $('#showCutFillMap').prop('checked'),
                showReferenceSurface: $('#showReferenceSurface').prop('checked'),
                boundary: {
                    enabled: $('#showBoundary').prop('checked'),
                    color: $('#boundaryColor').val(),
                    opacity: clamp01($('#boundaryOpacity').val()),
                    lineWidth: parsePositiveNumber($('#boundaryLineWidth').val(), 3),
                    fillColor: $('#boundaryFillColor').val(),
                    fillOpacity: clamp01($('#boundaryFillOpacity').val()),
                    hiddenColor: $('#boundaryHiddenColor').val(),
                    hiddenOpacity: clamp01($('#boundaryHiddenOpacity').val())
                },
                grid: {
                    enabled: $('#showGrid').prop('checked'),
                    color: $('#gridColor').val(),
                    opacity: clamp01($('#gridOpacity').val()),
                    lineWidth: parsePositiveNumber($('#gridLineWidth').val(), 1.5),
                    hiddenColor: $('#gridHiddenColor').val(),
                    hiddenOpacity: clamp01($('#gridHiddenOpacity').val())
                },
                heatmap: {
                    enabled: $('#showHeatmap').prop('checked'),
                    valueType: 'height-difference',
                    opacity: clamp01($('#heatmapOpacity').val()),
                    offset: parseFiniteNumber($('#heatmapOffset').val(), 0.2),
                    sideFaces: $('#heatmapSideFaces').prop('checked'),
                    sideOpacity: clamp01($('#heatmapSideOpacity').val()),
                    // 기본값에서는 colorRamp를 전달하지 않습니다.
                    // 이 경우 엔진의 기존 Heatmap 팔레트가 그대로 사용됩니다.
                    // 사용자가 사용자 색상 사용을 체크했을 때만 custom colorRamp를 전달합니다.
                    ...($('#useCustomHeatmapColors').prop('checked') ? {
                        colorRamp: [
                            { value: 0, color: $('#heatmapLowColor').val() },
                            { value: 0.5, color: $('#heatmapMidColor').val() },
                            { value: 1, color: $('#heatmapHighColor').val() }
                        ]
                    } : {})
                },
                verticalLines: {
                    enabled: $('#showCutFillMap').prop('checked'),
                    cutColor: $('#verticalCutColor').val(),
                    fillColor: $('#verticalFillColor').val(),
                    invalidColor: $('#verticalInvalidColor').val(),
                    opacity: clamp01($('#verticalOpacity').val()),
                    radius: parsePositiveNumber($('#verticalRadius').val(), undefined),
                    hiddenColor: $('#verticalHiddenColor').val(),
                    hiddenOpacity: clamp01($('#verticalHiddenOpacity').val()),
                    pointSize: parsePositiveNumber($('#verticalPointSize').val(), undefined),
                    showEndpoints: $('#verticalShowEndpoints').prop('checked')
                },
                reference: {
                    enabled: $('#showReferenceSurface').prop('checked'),
                    color: $('#referenceColor').val(),
                    opacity: clamp01($('#referenceOpacity').val()),
                    pointSize: parsePositiveNumber($('#referencePointSize').val(), undefined),
                    depthTest: $('#referenceDepthTest').prop('checked'),
                    depthWrite: false,
                    sizeAttenuation: true
                }
            }
        };
    }
    // @example-code:end surface.options
    /**
     * 입력한 다각형과 현재 옵션으로 분석 영역을 구성합니다.
     *
     * @param {object} drawInfo 지도에서 입력한 영역
     * @param {string} name 분석 이름
     * @returns {SurfaceVolumeAreaOption} 영역 설정
     */
    function createAreaOption(drawInfo, name) {
        const option = createAnalysisOptionFromUI();
        return {
            id: createAnalysisId(),
            name: name || '표면 체적 분석',
            geoVertex: drawInfo.geoVertex,
            worldVertex: drawInfo.worldVertex,
            target: createTargetOption(),
            referenceSurface: createReferenceOption(),
            resolution: option.resolution,
            surfaceSampling: option.surfaceSampling,
            visualization: option.visualization
        };
    }
    /**
     * 영역 입력창과 결과 목록의 공통 버튼 템플릿을 렌더링합니다.
     *
     * @param {string} selector 템플릿의 버튼 선택자
     * @param {boolean} [visible] 가시화 버튼의 현재 표시 여부
     * @returns {string} 상태와 Guide 키가 포함된 버튼 HTML
     * @throws {Error} 필요한 버튼 템플릿이 없는 경우
     */
    function renderAreaAction(selector, visible) {
        const template = actionTemplate?.content.querySelector(selector);
        if (!template) throw new Error('영역 조작 버튼 템플릿을 찾지 못했습니다: ' + selector);
        const button = template.cloneNode(true);
        if (typeof visible === 'boolean') setVisualizationButtonState(button, visible);
        return button.outerHTML;
    }
    /**
     * 영역 중심에 이름과 격자 크기 입력창을 표시합니다.
     *
     * @param {object} drawInfo 지도에서 입력한 영역
     */
    function createInputOverlay(drawInfo) {
        removeInputOverlay();
        const center = getPolygonCenter(drawInfo?.geoVertex);
        const projected = formatArea(drawInfo?.projected);
        const html = `
                <div class="u3-popup surface-volume-input-popup">
                    <label style="margin-bottom: 10%">영역 수평 면적 : ${projected}</label>

                    <div class="form-group form-inline form-group-sm">
                        <label>분석 이름</label>
                        <input class="form-control input-sm input-name" data-api-help="surface.compute"
                               type="text"
                               value="표면 체적 분석">
                    </div>
                     <div class="form-group form-inline form-group-sm">
                        <label>격자 크기</label>
                        <input class="form-control input-sm input-resolution" data-api-help="surface.grid"
                               type="number"
                               min="0.05"
                               step="0.05"
                               value="${escapeHtml($('#resolution').val())}">
                    </div>
                    <div style="margin-top: 8px;">
                        ${renderAreaAction('.btn-submit')}

                        ${renderAreaAction('.btn-cancel')}
                    </div>
                </div>
            `;
        inputOverlay = new GeOnDT.overlay.U3dOverlay({
            name: 'surfaceVolumeInputOverlay',
            element: html,
            position: center,
            autoAnchor: true
        });
        app.addOverlay(inputOverlay);
        inputOverlay.show();
        initInputOverlayEvent(inputOverlay, drawInfo);
    }
    /**
     * 영역 입력창의 실행과 취소를 연결합니다.
     *
     * @param {object} overlay 입력 오버레이
     * @param {object} drawInfo 지도에서 입력한 영역
     */
    function initInputOverlayEvent(overlay, drawInfo) {
        const $element = $(overlay.getElement());
        // @example-code:start surface.compute
        $element.on('click.surfaceVolumeExample', '.btn-submit', async function (event) {
            const $root = $(event.target).closest('.surface-volume-input-popup');
            try {
                $('#resolution').val($root.find('.input-resolution').val());
                applyAnalysisInputToAnalyzer();
                const areaOption = createAreaOption(drawInfo, String($root.find('.input-name').val() || '').trim());
                removeInputOverlay();
                const area = analy.addVolumeArea(areaOption);
                const id = getAreaId(area);
                printSurfaceVolumeList();
                const result = await analy.runAnalysis(id);
                if (disposed)
                    return;
                applyInitialVisualizations(id);
                printSurfaceVolumeResult(result);
                printSurfaceVolumeList();
            }
            catch (error) {
                if (error?.name === 'AbortError' || disposed) return;
                setAnalysisWarning(error.message || '분석을 시작하지 못했습니다.');
                console.error(error);
            }
        });
        // @example-code:end surface.compute
        $element.on('click.surfaceVolumeExample', '.btn-cancel', function () {
            removeInputOverlay();
            // @example-code:start surface.draw-cancel
            analy.cancelDraw();
            // @example-code:end surface.draw-cancel
        });
    }
    /**
     * 예제가 만든 입력 오버레이를 제거합니다.
     */
    function removeInputOverlay() {
        if (!inputOverlay)
            return;
        app.removeOverlay(inputOverlay);
        inputOverlay = undefined;
    }
    /**
     * 분석 영역 목록과 영역별 조작을 갱신합니다.
     */
    function printSurfaceVolumeList() {
        if (disposed)
            return;
        if (!analy)
            return;
        const list = analy.getVolumeAreaList?.() || [];
        let html = '';
        list.forEach(function (area) {
            const parameter = getAreaParameter(area);
            const result = area.getResult?.() || area.result;
            const id = getAreaId(area);
            const status = area.getStatus?.() || area.status || 'ready';
            const visualState = getAreaVisualizationState(id);
            const resolution = Number(parameter.resolution ?? area.resolution ?? 0.5);
            html += `
                    <div class="surface-volume-item" data-id="${escapeHtml(id)}">
                        <div>
                            <div class="surface-volume-item-title">
                                ${escapeHtml(parameter.name || id)}
                            </div>

                            <div class="surface-volume-item-info">
                                <span>상태</span>
                                <span>${escapeHtml(status)}</span>

                                <span>격자</span>
                                <span>${formatNumber(resolution, 2)} m</span>

                                <span>추정 체적</span>
                                <span>${result
                ? formatVolume(result.volume?.estimated ??
                    result.volume?.cut)
                : '-'}</span>
                            </div>

                            <div class="surface-volume-item-edit">
                                <input class="edit-resolution" data-api-help="surface.grid"
                                       type="number"
                                       value="${escapeHtml(resolution)}"
                                       min="0.05"
                                       step="0.05"
                                       title="격자 크기">
                            </div>
                        </div>

                        <div class="surface-volume-tabs" role="group" aria-label="분석 및 가시화 화면 선택">
                            <button type="button" class="surface-volume-tab active"
                                    data-tab="analysis" aria-pressed="true">
                                분석
                            </button>

                            <button type="button" class="surface-volume-tab"
                                    data-tab="visualization" aria-pressed="false">
                                가시화
                            </button>
                        </div>

                        <div class="surface-volume-panel active"
                             data-panel="analysis">
                            <div class="surface-volume-item-actions">
                                ${renderAreaAction('.btn-volume-update')}

                                ${renderAreaAction('.btn-volume-show-result')}

                                ${renderAreaAction('.btn-volume-remove')}
                            </div>
                        </div>

                        <div class="surface-volume-panel"
                             data-panel="visualization">
                            <div class="surface-volume-item-actions">
                                ${renderAreaAction('[data-visual="boundary"]', visualState.boundary)}
                                ${renderAreaAction('[data-visual="grid"]', visualState.grid)}

                                ${renderAreaAction('[data-visual="heatmap"]', visualState.heatmap)}

                                ${renderAreaAction('[data-visual="verticalLines"]', visualState.verticalLines)}

                                ${renderAreaAction('[data-visual="reference"]', visualState.reference)}

                            </div>
                            <div class="surface-volume-item-actions surface-volume-bulk-actions">
                                ${renderAreaAction('.btn-volume-hide-visuals')}

                                ${renderAreaAction('.btn-volume-show-visuals')}

                                ${renderAreaAction('.btn-volume-remove-visuals')}
                            </div>
                        </div>
                    </div>
                `;
        });
        if (!html) {
            html = '<pre class="empty-content">표면 체적 분석 내용이 없습니다.</pre>';
        }
        $('.surface-volume-list').html(html);
    }
    /**
     * 영역의 격자 크기를 검증하고 재계산합니다.
     *
     * @this {HTMLElement} 재분석 버튼
     * @returns {Promise<void>} 갱신 완료
     */
    // @example-code:start surface.recompute
    async function updateVolumeArea() {
        const $item = $(this).closest('.surface-volume-item');
        const id = $item.attr('data-id');
        try {
            const resolution = parsePositiveNumber($item.find('.edit-resolution').val(), 0.5);
            const result = await analy.editVolumeArea(id, { resolution: resolution });
            if (disposed)
                return;
            applyInitialVisualizations(id);
            printSurfaceVolumeList();
            printSurfaceVolumeResult(result);
        }
        catch (error) {
            if (error?.name === 'AbortError' || disposed) return;
            setAnalysisWarning(error.message);
        }
    }
    // @example-code:end surface.recompute
    /**
     * 선택한 영역의 계산 결과를 표시합니다.
     *
     * @this {HTMLElement} 결과 버튼
     */
    // @example-code:start surface.results
    function showVolumeAreaResult() {
        const id = $(this)
            .closest('.surface-volume-item')
            .attr('data-id');
        const result = analy.getResult(id);
        if (!result) {
            setAnalysisWarning('선택한 영역의 계산 결과가 없습니다.');
            return;
        }
        window.toggleExamplePanel('surface-volume-results', true);
        printSurfaceVolumeResult(result);
    }
    // @example-code:end surface.results
    /**
     * 누른 버튼이 속한 영역 식별값을 찾습니다.
     *
     * @param {HTMLElement} button 영역 버튼
     * @returns {string} 영역 식별값
     */
    function getClickedAreaId(button) {
        return $(button)
            .closest('.surface-volume-item')
            .attr('data-id');
    }
    /**
     * 시각화 종류에 대응하는 고정 식별값을 반환합니다.
     *
     * @param {string} visualType 시각화 종류
     * @returns {string} 시각화 식별값
     */
    function getVisualizationId(visualType) {
        return {
            boundary: 'boundary-main',
            grid: 'grid-main',
            heatmap: 'height-heatmap',
            verticalLines: 'volume-lines',
            reference: 'reference-points'
        }[visualType];
    }
    /**
     * 영역에 등록된 시각화의 표시 상태를 읽습니다.
     *
     * @param {string} areaId 영역 식별값
     * @returns {Record<string, boolean>} 종류별 표시 상태
     */
    function getAreaVisualizationState(areaId) {
        return ['boundary', 'grid', 'heatmap', 'verticalLines', 'reference']
            .reduce(function (state, visualType) {
            const handle = analy.getVisualization(areaId, getVisualizationId(visualType));
            state[visualType] = !!handle && handle.object.visible !== false;
            return state;
        }, {});
    }
    /**
     * 영역의 분석·가시화 탭을 전환합니다.
     *
     * @this {HTMLElement} 탭 버튼
     */
    function switchVolumeItemTab() {
        const $tab = $(this);
        const tabName = $tab.attr('data-tab');
        const $item = $tab.closest('.surface-volume-item');
        $item.find('.surface-volume-tab').removeClass('active').attr('aria-pressed', 'false');
        $tab.addClass('active').attr('aria-pressed', 'true');
        $item.find('.surface-volume-panel').removeClass('active');
        $item.find('[data-panel="' + tabName + '"]').addClass('active');
    }
    /**
     * 실제 가시성에 맞춰 버튼 색상·상태 문구·접근성 정보를 함께 갱신합니다.
     *
     * @param {HTMLElement} button 가시화 토글 버튼
     * @param {boolean} visible 표시 여부
     */
    function setVisualizationButtonState(button, visible) {
        button.classList.toggle('active', visible);
        button.setAttribute('aria-pressed', String(visible));
        button.querySelector('.surface-volume-visual-state').textContent = visible ? '켜짐' : '꺼짐';
    }
    /**
     * 선택한 시각화를 생성하거나 표시를 전환합니다.
     *
     * @this {HTMLElement} 시각화 버튼
     */
    // @example-code:start surface.visual-toggle
    function toggleVisualization() {
        const visualType = $(this).attr('data-visual');
        const id = getClickedAreaId(this);
        const visualizationId = getVisualizationId(visualType);
        const handle = analy.getVisualization(id, visualizationId);
        try {
            if (!handle) {
                addVisualizationByType(id, visualType);
            }
            else if (handle.object.visible === false) {
                handle.show();
            }
            else {
                handle.hide();
            }
            const current = analy.getVisualization(id, visualizationId);
            setVisualizationButtonState(this, !!current && current.object.visible !== false);
        }
        catch (error) {
            setAnalysisWarning(error.message);
        }
    }
    // @example-code:end surface.visual-toggle
    /**
     * 영역 생성 시 저장한 옵션에 따라 시각화를 구성합니다.
     *
     * @param {string} id 영역 식별값
     */
    function applyInitialVisualizations(id) {
        const area = analy.getVolumeArea(id);
        const parameter = getAreaParameter(area);
        const visualization = parameter.visualization || {};
        // 분석 객체 생성 시점의 가시화 설정을 기준으로 helper를 최초 생성합니다.
        [
            ['boundary', visualization.showBoundary !== false && visualization.boundary?.enabled !== false],
            ['grid', visualization.showGrid !== false && visualization.grid?.enabled !== false],
            ['heatmap', visualization.heatmap?.enabled !== false],
            ['verticalLines',
                visualization.showCutFillMap !== false &&
                    visualization.verticalLines?.enabled !== false
            ],
            ['reference',
                visualization.showReferenceSurface !== false &&
                    visualization.reference?.enabled !== false
            ]
        ].forEach(function (entry) {
            if (!entry[1]) {
                return;
            }
            try {
                addVisualizationByType(id, entry[0], true);
            }
            catch (error) {
                setAnalysisWarning(error.message);
            }
        });
    }
    /**
     * 종류별 공개 API로 시각화를 추가합니다.
     *
     * @param {string} id 영역 식별값
     * @param {string} visualType 시각화 종류
     * @param {boolean} [replace=true] 같은 식별값을 교체할지 여부
     */
    // @example-code:start surface.visual-create
    function addVisualizationByType(id, visualType, replace = true) {
        const area = analy.getVolumeArea(id);
        const parameter = getAreaParameter(area);
        const visualization = parameter.visualization || {};
        const common = {
            id: getVisualizationId(visualType),
            replace: replace,
            visible: true
        };
        if (visualType === 'boundary') {
            analy.addBoundary(id, {
                ...(visualization.boundary || {}),
                ...common
            });
            return;
        }
        if (visualType === 'grid') {
            analy.addGrid(id, {
                ...(visualization.grid || {}),
                ...common
            });
            return;
        }
        if (visualType === 'heatmap') {
            analy.addHeatmap(id, {
                ...(visualization.heatmap || {}),
                ...common,
                valueAccessor: function (cell) {
                    return cell.heatmapValue;
                }
            });
            return;
        }
        if (visualType === 'verticalLines') {
            analy.addVerticalLines(id, {
                ...(visualization.verticalLines || {}),
                ...common
            });
            return;
        }
        if (visualType === 'reference') {
            analy.addReference(id, {
                ...(visualization.reference || {}),
                ...common
            });
        }
    }
    // @example-code:end surface.visual-create
    /**
     * 해당 영역의 시각화를 모두 숨깁니다.
     *
     * @this {HTMLElement} 숨김 버튼
     */
    // @example-code:start surface.visual-hide
    function hideAreaVisualizations() {
        analy.hideAreaVisualizations(getClickedAreaId(this));
        $(this)
            .closest('.surface-volume-item')
            .find('.btn-volume-visual-toggle')
            .each(function () {setVisualizationButtonState(this, false);});
    }
    // @example-code:end surface.visual-hide
    /**
     * 등록된 시각화를 모두 표시합니다.
     *
     * @this {HTMLElement} 표시 버튼
     */
    // @example-code:start surface.visual-show
    function showAreaVisualizations() {
        analy.showAreaVisualizations(getClickedAreaId(this));
        $(this)
            .closest('.surface-volume-item')
            .find('.btn-volume-visual-toggle')
            .each(function () {
            const visualType = $(this).attr('data-visual');
            const handle = analy.getVisualization(getClickedAreaId(this), getVisualizationId(visualType));
            setVisualizationButtonState(this, !!handle && handle.object.visible !== false);
        });
    }
    // @example-code:end surface.visual-show
    /**
     * 해당 영역의 시각화만 제거합니다.
     *
     * @this {HTMLElement} 제거 버튼
     */
    // @example-code:start surface.visual-remove
    function removeAreaVisualizations() {
        analy.removeAllVisualizations(getClickedAreaId(this));
        $(this)
            .closest('.surface-volume-item')
            .find('.btn-volume-visual-toggle')
            .each(function () {setVisualizationButtonState(this, false);});
    }
    // @example-code:end surface.visual-remove
    /**
     * 해당 영역과 시각화를 제거하고 결과를 비웁니다.
     *
     * @this {HTMLElement} 영역 삭제 버튼
     */
    // @example-code:start surface.remove
    function removeVolumeArea() {
        const id = $(this)
            .closest('.surface-volume-item')
            .attr('data-id');
        analy.removeVolumeAreaById(id);
        if (currentComputeId === id) {
            currentComputeId = undefined;
        }
        clearSurfaceVolumeResult();
        printSurfaceVolumeList();
    }
    // @example-code:end surface.remove
    /**
     * 현재 분석 설정을 브라우저 로컬 저장소에 보관합니다.
     */
    // @example-code:start surface.save
    function saveAnalysisParam() {
        try {
            const params = analy.getParam();
            savedAnalysisParamString = JSON.stringify(params);
            localStorage.setItem('surfaceVolumeAnalysis', savedAnalysisParamString);
            alert('표면 체적 분석 설정이 저장되었습니다.');
        }
        catch (error) {
            setAnalysisWarning('분석 설정 저장에 실패했습니다: ' + error.message);
        }
    }
    // @example-code:end surface.save
    /**
     * 저장 형식과 대상을 검증한 뒤 분석 영역을 복원합니다.
     *
     * @returns {Promise<void>} 복원 완료
     */
    // @example-code:start surface.load
    async function loadAnalysisParam() {
        const text = savedAnalysisParamString ||
            localStorage.getItem('surfaceVolumeAnalysis');
        if (!text) {
            setAnalysisWarning('저장된 분석 설정이 없습니다.');
            return;
        }
        try {
            const params = JSON.parse(text);
            if (params?.type !== 'SurfaceVolume' || !Array.isArray(params.areas))
                throw new Error('저장된 표면 체적 분석 형식이 올바르지 않습니다.');
            // Object3D는 JSON에 포함되지 않으므로 호출자가 제공한 현재 객체를 다시 연결합니다.
            for (const value of [params, ...params.areas]) {
                if (value.target?.type === SURFACE_VOLUME_TARGET_TYPE.OBJECT3D) {
                    if (!window.surfaceVolumeTarget?.isObject3D)
                        throw new Error('window.surfaceVolumeTarget에 분석할 Object3D를 먼저 지정하세요.');
                    value.target.object = window.surfaceVolumeTarget;
                }
                await example.prepareTarget(value.target);
                if (disposed)
                    return;
            }
            await analy.loadParam(params, {
                replace: true,
                compute: false
            });
            if (disposed)
                return;
            clearSurfaceVolumeResult();
            printSurfaceVolumeList();
            setAnalysisStatus('불러오기 완료');
            setProgress(0, '저장된 분석 영역을 불러왔습니다. 필요 시 재분석하세요.');
        }
        catch (error) {
            setAnalysisWarning('분석 설정 불러오기에 실패했습니다: ' + error.message);
        }
    }
    // @example-code:end surface.load
    /**
     * 면적·체적·높이와 샘플링 품질을 결과 패널에 표시합니다.
     *
     * @param {SurfaceVolumeComputeResult | undefined} result 계산 결과
     */
    // @example-code:start surface.result-values
    function printSurfaceVolumeResult(result) {
        if (disposed)
            return;
        if (!result) {
            clearSurfaceVolumeResult();
            return;
        }
        $('#resultProjectedArea').text(formatArea(result.area?.projected));
        $('#resultSurfaceArea').text('표면 면적: ' +
            formatArea(result.area?.surface));
        $('#resultPerimeter').text(formatLength(result.area?.perimeter));
        $('#resultEffectiveArea').text('유효 면적: ' +
            formatArea(result.area?.effective));
        $('#resultCutVolume').text(formatVolume(result.volume?.cut));
        $('#resultFillVolume').text(formatVolume(result.volume?.fill));
        $('#resultNetVolume').text(formatVolume(result.volume?.net));
        $('#resultEstimatedVolume').text('추정 체적: ' +
            formatVolume(result.volume?.estimated ??
                result.volume?.cut));
        $('#resultAverageHeight').text(formatLength(result.height?.average));
        $('#resultHeightRange').text('최소/최대: ' +
            formatLength(result.height?.min) +
            ' / ' +
            formatLength(result.height?.max));
        $('#resultValidGrid').text(formatInteger(result.sampling?.validCellCount));
        $('#resultInvalidGrid').text('누락 격자: ' +
            formatInteger(result.sampling?.invalidCellCount));
        $('#resultCoverage').text(formatPercent(result.sampling?.coverageRatio));
        $('#resultResolution').text('격자 크기: ' +
            formatLength(result.sampling?.resolution));
        const warnings = result.warnings || [];
        if (warnings.length > 0) {
            setAnalysisWarning(warnings
                .map(function (warning) {
                return typeof warning === 'string'
                    ? warning
                    : warning.message;
            })
                .filter(Boolean)
                .join('\n'));
        }
        else {
            clearAnalysisWarning();
        }
    }
    // @example-code:end surface.result-values
    /**
     * 선택한 계산 결과의 수치를 비웁니다.
     */
    function clearSurfaceVolumeResult() {
        if (disposed)
            return;
        [
            '#resultProjectedArea',
            '#resultPerimeter',
            '#resultCutVolume',
            '#resultFillVolume',
            '#resultNetVolume',
            '#resultAverageHeight',
            '#resultValidGrid',
            '#resultCoverage'
        ].forEach(function (selector) {
            $(selector).text('-');
        });
        $('#resultSurfaceArea').text('표면 면적: -');
        $('#resultEffectiveArea').text('유효 면적: -');
        $('#resultEstimatedVolume').text('추정 체적: -');
        $('#resultHeightRange').text('최소/최대: -');
        $('#resultInvalidGrid').text('누락 격자: -');
        $('#resultResolution').text('격자 크기: -');
        clearAnalysisWarning();
    }
    /**
     * 분석 진행률과 안내 문구를 갱신합니다.
     *
     * @param {number} ratio 진행 비율
     * @param {string} message 안내 문구
     */
    function setProgress(ratio, message) {
        if (disposed)
            return;
        const normalizedRatio = clamp01(ratio);
        const percent = Math.floor(normalizedRatio * 100);
        $('#analysisProgressMessage').text(message || '');
        $('#analysisProgressPercent').text(percent + '%');
        $('#analysisProgressBar').css('width', percent + '%');
    }
    /**
     * 분석 상태 문구를 갱신합니다.
     *
     * @param {string} text 상태 문구
     */
    function setAnalysisStatus(text) {
        if (disposed)
            return;
        $('.analysis-status-text').text(text);
    }
    /**
     * 설정·결과 패널에 같은 경고를 표시합니다.
     *
     * @param {string} message 경고 문구
     */
    function setAnalysisWarning(message) {
        if (disposed)
            return;
        $('.analysis-warning')
            .text(message)
            .show();
    }
    /**
     * 설정·결과 패널의 경고를 비웁니다.
     */
    function clearAnalysisWarning() {
        if (disposed)
            return;
        $('.analysis-warning')
            .empty()
            .hide();
    }
    /**
     * 계산 단계에 맞는 안내 문구를 반환합니다.
     *
     * @param {string} phase 계산 단계
     * @returns {string} 안내 문구
     */
    function getPhaseMessage(phase) {
        const messages = {
            'prepare-target': '분석 대상을 준비하고 있습니다.',
            'load-tiles': '분석 영역의 3D Tiles를 불러오고 있습니다.',
            'generate-grid': '분석 격자를 생성하고 있습니다.',
            'sample-current-surface': '대상 모델의 표면 높이를 검색하고 있습니다.',
            'sample-reference-surface': '기준면의 높이를 검색하고 있습니다.',
            'calculate-volume': '면적과 체적을 계산하고 있습니다.',
            'build-visualization': '분석 결과를 가시화하고 있습니다.',
            'complete': '분석이 완료되었습니다.'
        };
        return messages[phase] || '분석을 수행하고 있습니다.';
    }
    /**
     * 영역의 식별값을 문자열로 읽습니다.
     *
     * @param {object} area 분석 영역
     * @returns {string} 영역 식별값
     */
    function getAreaId(area) {
        return String(area?.getId?.() ??
            area?.id ??
            '');
    }
    /**
     * 영역의 공개 저장 설정을 읽습니다.
     *
     * @param {object} area 분석 영역
     * @returns {object} 영역 설정
     */
    function getAreaParameter(area) {
        return area?.getParameter?.() || area || {};
    }
    /**
     * 위경도 꼭짓점의 평균으로 입력창 위치를 구합니다.
     *
     * @param {Array<import('three').Vector3Like>} positions 위경도 좌표계(EPSG:4326) 꼭짓점
     * @returns {import('three').Vector3Like} 위경도 좌표계(EPSG:4326) 중심
     * @throws {Error} 꼭짓점이 세 개 미만인 경우
     */
    function getPolygonCenter(positions) {
        if (!Array.isArray(positions) || positions.length < 3)
            throw new Error('분석 영역에 세 개 이상의 꼭짓점이 필요합니다.');
        const sum = positions.reduce(function (result, position) {
            result.x += Number(position.x) || 0;
            result.y += Number(position.y) || 0;
            result.z += Number(position.z) || 0;
            return result;
        }, {
            x: 0,
            y: 0,
            z: 0
        });
        return {
            x: sum.x / positions.length,
            y: sum.y / positions.length,
            z: sum.z / positions.length
        };
    }
    /**
     * 새 분석 영역의 식별값을 만듭니다.
     *
     * @returns {string} 영역 식별값
     */
    function createAnalysisId() {
        if (window.crypto?.randomUUID) {
            return window.crypto.randomUUID();
        }
        return 'surface-volume-' +
            Date.now() +
            '-' +
            Math.random().toString(16).slice(2);
    }
    /**
     * 입력 숫자를 확인합니다.
     *
     *
     * @param {string | number | undefined} value 입력값
     * @param {number | undefined} fallback 입력이 없는 경우의 기본값
     * @returns {number | undefined} 유한한 숫자 또는 기본값
     * @throws {Error} 입력이 비었거나 숫자가 아닌 경우
     */
    function parseFiniteNumber(value, fallback) {
        if (value === undefined || value === null)
            return fallback;
        if (String(value).trim() === '' || !Number.isFinite(Number(value)))
            throw new Error('숫자를 올바르게 입력하세요.');
        return Number(value);
    }
    /**
     * 양수 또는 자동 크기를 확인합니다.
     *
     *
     * @param {string | number | undefined} value 입력값
     * @param {number | undefined} fallback 기본값이며 undefined이면 0을 자동 크기로 처리
     * @returns {number | undefined} 양수 또는 자동 크기
     * @throws {Error} 음수 또는 허용되지 않는 0인 경우
     */
    function parsePositiveNumber(value, fallback) {
        const number = parseFiniteNumber(value, fallback);
        if (number === 0 && fallback === undefined)
            return undefined;
        if (!Number.isFinite(number) || number <= 0)
            throw new Error('0보다 큰 값을 입력하세요.');
        return number;
    }
    /**
     * 비율을 0부터 1까지로 제한합니다.
     *
     * @param {number | string} value 비율 입력
     * @returns {number} 보정한 비율
     */
    function clamp01(value) {
        const number = Number(value);
        if (!Number.isFinite(number))
            return 0;
        return Math.max(0, Math.min(1, number));
    }
    /**
     * 표시 숫자에 한글 자릿수 구분을 적용합니다.
     *
     * @param {number} value 표시 값
     * @param {number} fractionDigits 소수 자릿수
     * @returns {string} 숫자 또는 누락 표시
     */
    function formatNumber(value, fractionDigits) {
        const number = Number(value);
        if (!Number.isFinite(number))
            return '-';
        return number.toLocaleString('ko-KR', {
            minimumFractionDigits: fractionDigits,
            maximumFractionDigits: fractionDigits
        });
    }
    /**
     * 표시 개수를 정수로 반올림합니다.
     *
     * @param {number} value 개수
     * @returns {string} 개수 또는 누락 표시
     */
    function formatInteger(value) {
        const number = Number(value);
        if (!Number.isFinite(number))
            return '-';
        return Math.round(number).toLocaleString('ko-KR');
    }
    /**
     * 길이 결과에 단위를 붙입니다.
     *
     * @param {number} value 길이
     * @returns {string} 길이 또는 누락 표시
     */
    function formatLength(value) {
        const number = Number(value);
        if (!Number.isFinite(number))
            return '-';
        return formatNumber(number, 2) + ' m';
    }
    /**
     * 면적 결과에 단위를 붙입니다.
     *
     * @param {number} value 면적
     * @returns {string} 면적 또는 누락 표시
     */
    function formatArea(value) {
        const number = Number(value);
        if (!Number.isFinite(number))
            return '-';
        return formatNumber(number, 2) + ' m²';
    }
    /**
     * 체적 결과에 단위를 붙입니다.
     *
     * @param {number} value 체적
     * @returns {string} 체적 또는 누락 표시
     */
    function formatVolume(value) {
        const number = Number(value);
        if (!Number.isFinite(number))
            return '-';
        return formatNumber(number, 2) + ' m³';
    }
    /**
     * 비율을 백분율로 표시합니다.
     *
     * @param {number} value 비율
     * @returns {string} 백분율 또는 누락 표시
     */
    function formatPercent(value) {
        const number = Number(value);
        if (!Number.isFinite(number))
            return '-';
        return formatNumber(number * 100, 2) + '%';
    }
    /**
     * 사용자 이름과 값을 HTML 텍스트로 안전하게 표시합니다.
     *
     * @param {string | number} value 표시 값
     * @returns {string} 이스케이프한 텍스트
     */
    function escapeHtml(value) {
        return String(value ?? '')
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#039;');
    }
    $root.on('click.surfaceVolumeExample', '.btn-open-result', () => window.toggleExamplePanel('surface-volume-results', true));
    $root.on('change.surfaceVolumeExample', '#targetType', () => {
        const objectMode = $('#targetType').val() === SURFACE_VOLUME_TARGET_TYPE.OBJECT3D;
        $('#objectTargetGuide').prop('hidden', !objectMode);
    });
    /** 기준면 방식에 필요한 입력과 해당 기준의 Guide를 표시합니다. */
    function updateReferenceInputs() {
        const type = $('#referenceType').val();
        const key = $('#referenceType option:selected').attr('data-api-help');
        $('#referenceType, #referenceLayerName, #referenceHeight').attr('data-api-help', key);
        $('.reference-height-row').prop('hidden', type !== SURFACE_VOLUME_REFERENCE_TYPE.CONSTANT_HEIGHT);
        $('.reference-layer-row').prop('hidden', type === SURFACE_VOLUME_REFERENCE_TYPE.CONSTANT_HEIGHT || type === SURFACE_VOLUME_REFERENCE_TYPE.LOWEST_HEIGHT || type === SURFACE_VOLUME_REFERENCE_TYPE.LOWEST_PLANE);
    }
    $root.on('change.surfaceVolumeExample', '#referenceType', updateReferenceInputs);
    updateReferenceInputs();
    context.elements.root.querySelector('#surface-volume-panel').dataset.ready = 'true';
    applyDefaultAnalysisOption();
    bindAnalysisEvents();
    bindAnalysisUIEvents();
    $('.btn-cancel-compute').prop('disabled', true);
    const modelPanel = context.elements.root.ownerDocument.querySelector('#common-model-layer-panel .panel-content');
    const modelTemplate = context.elements.root.querySelector('template[data-surface-model-controls]');
    if (!modelPanel || !modelTemplate)
        throw new Error('표면 체적 예제의 모델 레이어 패널을 준비하지 못했습니다.');
    const modelControls = modelTemplate.content.firstElementChild.cloneNode(true);
    modelPanel.append(modelControls);
    const $modelPanel = $(modelPanel);
    const $modelControls = $(modelControls);
    /**
     * 모델 패널에서 표시한 레이어를 분석 대상으로 선택합니다.
     *
     * @param {string} name 모델 레이어 이름
     */
    function selectModelTarget(name) {
        $('#targetType').val(SURFACE_VOLUME_TARGET_TYPE.LAYER).trigger('change');
        $('#targetLayerName').val(name);
    }
    /** 모델 패널의 체크 상태를 실제 앱 소유 레이어에 맞춥니다. */
    function synchronizeModelInputs() {
        if (disposed) return;
        for (const input of modelControls.querySelectorAll('[data-surface-layer-name]')) {
            if (input.disabled) continue;
            const layer = app.getLayerByName(input.dataset.surfaceLayerName);
            const visible = Boolean(layer?.getVisible());
            input.checked = visible;
            const row = input.closest('.common-layer-option');
            if (!layer && row.dataset.layerState === 'error') continue;
            row.dataset.layerState = layer ? (visible ? 'visible' : 'hidden') : 'missing';
            row.querySelector('[data-common-layer-state]').textContent = layer ? (visible ? '표시 중' : '숨김') : '생성 전';
        }
    }
    /**
     * 공통 모델 패널에서 예제 전용 Tiles·WFS의 생성·표시·오류를 연결합니다.
     *
     * @param {string} name 모델 레이어 이름
     * @param {boolean} visible 표시 여부
     * @returns {Promise<void>} 화면 갱신 완료
     */
    async function updateModelVisibility(name, visible) {
        const input = modelControls.querySelector('[data-surface-layer-name="' + name + '"]');
        const row = input.closest('.common-layer-option');
        const warning = modelControls.querySelector('[data-surface-model-warning]');
        input.disabled = true;
        row.dataset.layerState = 'loading';
        row.querySelector('[data-common-layer-state]').textContent = '처리 중';
        if (name === 'surface_volume_target') $modelControls.find('[data-surface-target-move]').prop('disabled', true);
        if (visible) selectModelTarget(name);
        try {
            await example.setLayerVisible(name, visible);
            if (disposed) return;
            warning.hidden = true;
            clearAnalysisWarning();
            setAnalysisStatus(visible ? '모델 레이어 표시 완료' : '모델 레이어 숨김');
        } catch (error) {
            if (disposed) return;
            input.checked = false;
            row.dataset.layerState = 'error';
            row.querySelector('[data-common-layer-state]').textContent = '오류';
            warning.textContent = error.message;
            warning.hidden = false;
            setAnalysisWarning(error.message);
        } finally {
            if (!disposed) {
                input.disabled = false;
                if (name === 'surface_volume_target') $modelControls.find('[data-surface-target-move]').prop('disabled', false);
                synchronizeModelInputs();
            }
        }
    }
    $modelPanel.on('change.surfaceVolumeExample', '[data-surface-layer-name]', event => {
        updateModelVisibility(event.target.dataset.surfaceLayerName, event.target.checked);
    });
    $modelPanel.on('change.surfaceVolumeExample', '[data-common-layer-name="seoul_u3f"]', event => {
        if (event.target.checked) selectModelTarget('seoul_u3f');
    });
    $modelControls.on('click.surfaceVolumeExample', '[data-surface-target-move]', () => updateModelVisibility('surface_volume_target', true));
    app.on('change', synchronizeModelInputs);
    updateModelVisibility('surface_volume_target', true);
    return () => {
        if (disposed)
            return;
        disposed = true;
        for (const { type, key } of subscriptions)
            analy.off(type, key);
        app.off('change', synchronizeModelInputs);
        $modelPanel.off('.surfaceVolumeExample');
        $modelControls.off('.surfaceVolumeExample');
        modelControls.remove();
        $root.off('.surfaceVolumeExample');
        $root.find('*').off('.surfaceVolumeExample');
        removeInputOverlay();
    };
}
