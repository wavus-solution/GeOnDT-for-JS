// 레거시 초기 이동 거리를 유지하여 대상이 카메라 가시 범위에 들어오게 합니다.
const TARGET_VIEW_OFFSET = 100;

/**
 * 예제 전용 분석과 필요한 대상 레이어를 준비합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {object} 분석 객체·대상 준비·정리 동작
 * @throws {Error} 표면 체적 분석 클래스를 사용할 수 없는 경우
 */
export function initialize(context) {
    const app = context.app;
    const Type = GeOnDT.analysis?.UAnalySurfaceVolume;
    if (!Type) throw new Error('표면 체적 분석 클래스를 사용할 수 없습니다.');
    const analysis = new Type({name: 'surface-volume-example-' + crypto.randomUUID()});
    app.addAnalysis(analysis);
    const ownedLayers = new Map();
    const pending = new Map();
    let disposed = false;
    let targetVisible = false;
    let visibilityRequest = 0;

    /**
     * 선택한 대상 레이어를 한 번만 준비합니다. 공통 레이어는 빌려 사용합니다.
     *
     * @param {SurfaceVolumeTargetOption} target 분석 대상
     * @returns {Promise<object | undefined>} 준비한 레이어 또는 객체 대상이면 undefined
     * @throws {Error} 대상이 없거나 준비 중 예제가 종료된 경우
     */
    // @example-code:start surface.model-preparation
    async function prepareTarget(target) {
        if (disposed) throw new Error('종료된 예제입니다.');
        if (target?.type !== 'layer') return undefined;
        const name = String(target.layerName || '').trim();
        if (!name) throw new Error('분석 대상 레이어 이름을 입력하세요.');
        if (pending.has(name)) return pending.get(name);
        let layer = app.getLayerByName(name);
        if (!layer) {
            if (name === 'surface_volume_target') {
                layer = new GeOnDT.model.U3dModelTilesLayer({
                    name, baseurl: `${GeOnDT_Proxy_Prefix}/data/3dtiles/model_tiles/tileset.json`,
                    rotation: {x: -90, y: 0, z: 0}, heightOffset: -15, viewSizeOffset: 0.7
                });
            } else if (name === 'WFSModelLayer_1') {
                layer = new GeOnDT.model.U3dModelWFSLayer({
                    name, baseurl: '/geoserver/digitaltwin/ows',
                    layername: 'z_kais_tl_spbd_buld_202007', fieldfloor: 'gro_flo_co',
                    fieldheightfloor: '', floorheight: 3, fieldKind: 'REFNF_ID', fieldlabel: 'buld_nm',
                    minlevel: 17, opacity: 1, drawline: false
                });
            } else {
                throw new Error('지도에 등록된 대상 레이어를 찾을 수 없습니다: ' + name);
            }
            app.addLayer(layer);
            ownedLayers.set(name, layer);
        }
        const work = (async () => {
            try {
                await layer.ready;
                if (disposed || app.isDisposed()) throw new Error('대상 준비 중 예제가 종료되었습니다.');
                layer.show(true);
                return layer;
            } catch (error) {
                pending.delete(name);
                if (!app.isDisposed() && ownedLayers.get(name) === layer && app.getLayerByName(name) === layer) {
                    app.removeLayer(name);
                    ownedLayers.delete(name);
                }
                throw error;
            }
        })();
        pending.set(name, work);
        return work;
    }
    // @example-code:end surface.model-preparation

    /**
     * 초기 3D Tiles의 표시를 전환하고 켤 때 대상 범위로 이동합니다.
     *
     * @param {boolean} visible 표시 여부
     * @returns {Promise<void>} 표시·이동 완료
     * @throws {Error} 예제가 종료되었거나 대상 준비·이동에 실패한 경우
     */
    // @example-code:start surface.model-view
    async function setTargetVisible(visible) {
        if (disposed) throw new Error('종료된 예제입니다.');
        targetVisible = visible;
        const request = ++visibilityRequest;
        const name = 'surface_volume_target';
        if (!visible) {
            app.getLayerByName(name)?.show(false);
            return;
        }
        const layer = await prepareTarget({type: 'layer', layerName: name});
        if (disposed) return;
        if (request !== visibilityRequest) {
            if (!targetVisible) layer.show(false);
            return;
        }
        layer.show(true);
        await app.fitLayerExtent(name, false, TARGET_VIEW_OFFSET);
        // 초기 이동 직후의 가시 범위가 남아 있으면 타일 탐색이 시작되지 않을 수 있습니다.
        if (!disposed && request === visibilityRequest) app.updateFrustum();
    }
    // @example-code:end surface.model-view

    /**
     * 모델 패널에서 선택한 레이어를 준비하고 표시를 전환합니다.
     *
     * @param {string} name 모델 레이어 이름
     * @param {boolean} visible 표시 여부
     * @returns {Promise<void>} 표시 전환 완료
     * @throws {Error} 예제가 종료되었거나 대상 준비에 실패한 경우
     */
    // @example-code:start surface.model-layers
    async function setLayerVisible(name, visible) {
        if (disposed) throw new Error('종료된 예제입니다.');
        if (name === 'surface_volume_target') return setTargetVisible(visible);
        if (visible) await prepareTarget({type: 'layer', layerName: name});
        if (!disposed) app.getLayerByName(name)?.show(visible);
    }
    // @example-code:end surface.model-layers

    return {
        analysis,
        prepareTarget,
        setTargetVisible,
        setLayerVisible,
        /** 예제가 소유한 분석·계산·레이어만 정리합니다. */
        dispose() {
            if (disposed) return;
            disposed = true;
            if (!app.isDisposed()) {
                analysis.stopDraw();
                analysis.cancelCompute();
                app.removeAnalysis(analysis.name);
                for (const [name, layer] of ownedLayers) {
                    if (app.getLayerByName(name) === layer) app.removeLayer(name);
                }
                app.setPanMode();
            }
            ownedLayers.clear();
            pending.clear();
        }
    };
}

/**
 * 편집기 재실행과 페이지 종료 시 예제 소유 자원을 해제합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {{dispose: function(): void}} example 예제 동작
 */
export function dispose(context, example) {example.dispose();}
