const DATA_URL = '/geoserver/digitaltwin/ows';
const MODEL_LAYERS = [
    {id: 'u3f', label: '부산 U3F 건물', kind: 'u3f'},
    {id: 'UDG_CNTS_LI', label: '공사구간', kind: 'wfs', color: '#ffd817', height: -20},
    {id: 'UDG_DRASY_LI', label: '배수설비', kind: 'wfs', color: '#ff851c', height: -30},
    {id: 'UDG_SWDPI_LI', label: '하수폐관', kind: 'wfs', color: '#2de0ae'},
    {id: 'UDG_SWPI_LI', label: '하수관거', kind: 'wfs', color: '#4db8db'}
];

/**
 * 측정별 분석 객체와 모델 레이어를 소유하고 공통 지도 설정을 복원합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {object} 측정·표시 조작과 상태 구독
 */
export function initialize(context) {
    const app = context.app;
    const records = new Map(), layers = new Map(), listeners = new Set();
    const opacity = {image: {enabled: app.getEnableOpacityImageLayers(), value: app.getOpacityImageLayers()},
        model: {enabled: app.getEnableOpacityModelLayers(), value: app.getOpacityModelLayers()}};
    const originalOpacity = structuredClone(opacity), originalUnderground = app.isUnderGroundMode();
    let underground = true, mode = 'extensions', target = 'basic', labels = [true, true, true, true];
    let targetWarning = '';
    let current, sequence = 0, disposed = false, message = '측정 시작 후 지점을 클릭하고 더블클릭하여 마칩니다.';

    /** 지도와 예제 화면에 상태 변경을 알립니다. */
    function notify() {
        if (disposed) return;
        app.setUpdateDate();
        listeners.forEach(listener => listener());
    }
    /**
     * 표시 중인 지정 모델만 교차 대상으로 연결합니다.
     *
     * @param {object} analysis 심도 분석
     */
    function applyTarget(analysis) {
        // @example-code:start depth.target
        analysis.setIntersectTarget(target === 'basic' ? undefined : [...layers.values()]
            .filter(entry => entry.kind === target && entry.status === 'ready' && entry.layer.getVisible())
            .map(entry => entry.layer.getScene()));
        // @example-code:end depth.target
    }
    /**
     * 예제 소유 분석과 SDK가 남기는 빈 표출 그룹을 해제합니다.
     *
     * @param {object} entry 측정 기록
     */
    function removeEntry(entry) {
        const sprites = entry.groups.flatMap(group => group.children.filter(object => object.isSprite));
        app.removeAnalysis(entry.analysis.name);
        // 기본 Sprite geometry는 Three.js 공유 객체이므로 예제 분석의 재질만 해제합니다.
        sprites.forEach(sprite => sprite.material.dispose());
        entry.groups.forEach(group => app.getSceneComment().remove(group));
    }
    /**
     * 현재 측정을 완료하거나 취소하고 지도 조작으로 돌아갑니다.
     *
     * @param {boolean} keep 완료 결과 유지 여부
     */
    function stop(keep) {
        targetWarning = '';
        if (!current) return;
        const entry = current;
        current = undefined;
        if (entry.clickObserverId) app.unkey('click', entry.clickObserverId);
        entry.analysis.deactive();
        if (keep && entry.analysis.getDistanceList().length) {
            entry.number = ++sequence;
            records.set(entry.analysis.name, entry);
        } else removeEntry(entry);
        app.setPanMode();
        app.setUnderGroundMode(underground);
    }
    /**
     * 다른 측정과 결과가 섞이지 않는 분석 객체를 준비합니다.
     *
     * @returns {object} 새 측정 기록
     * @throws {Error} 예제가 종료되었거나 모델 대상이 준비되지 않은 경우
     */
    function createMeasurement() {
        if (disposed) throw new Error('종료된 예제입니다.');
        stop(false);
        if (target !== 'basic' && ![...layers.values()].some(entry => entry.kind === target && entry.status === 'ready' && entry.layer.getVisible()))
            throw new Error('모델 패널에서 해당 대상을 켜고 준비가 끝난 뒤 측정하세요.');
        // @example-code:start depth.create
        const analysis = new GeOnDT.analysis.UAnalyDepth({name: 'depth-example-' + crypto.randomUUID()});
        app.addAnalysis(analysis);
        // @example-code:end depth.create
        const entry = {analysis, groups: [], number: 0, mode, acceptedClick: false, clickObserverId: null};
        current = entry;
        // @example-code:start depth.type
        analysis.setType(mode);
        // @example-code:end depth.type
        analysis.setLabelVisibility([...labels]);
        applyTarget(analysis);
        analysis.on('click', event => {if (current === entry && event.data) entry.acceptedClick = true;});
        analysis.on('end', () => {
            // SDK가 완료 지점 상태를 비운 다음 비활성화해야 완료 이벤트가 재진입하지 않습니다.
            queueMicrotask(() => {
                if (disposed || current !== entry || !analysis.getDistanceList().length) return;
                stop(true);
                message = '측정을 완료했습니다.';
                notify();
            });
        });
        const scene = app.getSceneComment(), previous = new Set(scene.children);
        try {
            // 앱은 나중에 등록한 리스너부터 실행하므로 SDK 입력보다 먼저 관찰자를 등록합니다.
            entry.clickObserverId = app.on('click', () => {
                if (current !== entry) return;
                const warning = entry.acceptedClick ? '' : '선택한 대상을 클릭하세요.';
                entry.acceptedClick = false;
                if (targetWarning !== warning) {targetWarning = warning; notify();}
            });
            // @example-code:start depth.start
            analysis.active();
            // @example-code:end depth.start
        }
        catch (error) {
            entry.groups = scene.children.filter(group => !previous.has(group));
            stop(false);
            throw error;
        }
        finally {entry.groups = scene.children.filter(group => !previous.has(group));}
        return entry;
    }
    /**
     * 모델을 처음 켤 때 생성하고 마지막으로 요청한 가시성을 적용합니다.
     *
     * @param {string} id 모델 식별자
     * @param {boolean} visible 표시 여부
     * @returns {Promise<void>} 모델 준비 완료
     * @throws {Error} 대상이 없거나 모델을 준비하지 못한 경우
     */
    async function setLayerVisible(id, visible) {
        if (disposed) return;
        const definition = MODEL_LAYERS.find(value => value.id === id);
        if (!definition) throw new Error('지원하지 않는 모델입니다.');
        let entry = layers.get(id);
        if (!entry && !visible) return;
        if (!entry) {
            const name = 'depth-data-' + id;
            let layer = app.getLayerByName(name);
            const owned = !layer, originalVisible = layer?.getVisible();
            // @example-code:start depth.layers
            if (!layer && definition.kind === 'u3f') {
                layer = app.create3DFModelLayer({name, baseName: 'busan',
                    baseUrl: `${GeOnDT_Proxy_Prefix}/dt-data/model-2.2/busan`,
                    minLevel: 17, maxLevel: 17, useProxy: false, opacity: 1, useGlobalOpacity: true});
            } else if (!layer) {
                layer = new GeOnDT.model.U3dModelWFSLayer({name, layerName: id, baseUrl: DATA_URL,
                    minLevel: 17, drawLine: false, useTerrain: false, version: '1.0.0', useProxy: false,
                    color: definition.color, pipeRadius: 0.5, featureType: '3d', opacity: 1, useGlobalOpacity: true,
                    heightFunction(feature) {
                        if (id === 'UDG_SWDPI_LI') return feature.properties.regu_cd === '26410100' ? -30 : -20;
                        if (id !== 'UDG_SWPI_LI') return definition.height;
                        // 하수관거는 각 정점의 높이를 직접 지정하던 기존 예제 동작을 유지합니다.
                        const lines = feature.geometry.coordinates;
                        const positions = typeof lines[0]?.[0] === 'number' ? lines : lines.flat();
                        for (const position of positions) position[2] = -20;
                        return 0;
                    }});
                app.addLayer(layer);
            }
            // @example-code:end depth.layers
            if (!layer) throw new Error('모델을 만들지 못했습니다.');
            entry = {...definition, layer, owned, originalVisible, visible, status: 'loading', error: ''};
            layers.set(id, entry);
        }
        entry.visible = visible;
        notify();
        try {
            await entry.layer.ready;
            if (disposed || app.isDisposed()) return;
            entry.layer.show(entry.visible);
            entry.status = 'ready'; entry.error = '';
            if (current) applyTarget(current.analysis);
            notify();
        } catch (error) {
            if (disposed) return;
            entry.status = 'error'; entry.error = error instanceof Error ? error.message : String(error);
            entry.visible = false;
            notify();
            throw error;
        }
    }
    /**
     * 좌표 입력 전 필수 숫자와 허용 범위를 검증합니다.
     *
     * @param {Array<{x: number, y: number, z: number}>} points 위경도 좌표계(EPSG:4326)의 두 지점
     * @throws {Error} 좌표 개수·필수 숫자·위경도 범위가 잘못된 경우
     */
    function validateCoordinates(points) {
        if (!Array.isArray(points) || points.length !== 2 || points.some(point => !point
            || ![point.x, point.y, point.z].every(Number.isFinite) || Math.abs(point.x) > 180 || Math.abs(point.y) >= 90))
            throw new Error('두 지점의 경도(-180~180), 위도(-90 초과~90 미만), 높이를 숫자로 입력하세요.');
    }

    const example = {
        /** 지도 클릭 측정을 시작합니다. */
        start() {createMeasurement(); message = '지점을 클릭하고 더블클릭하여 측정을 마치세요.'; notify();},
        /** 진행 중 입력을 취소하고 완료 결과는 유지합니다. */
        cancel() {if (!disposed) {stop(false); message = '진행 중 측정을 취소했습니다.'; notify();}},
        /**
         * 입력한 두 위경도 지점의 측정을 추가합니다.
         *
         * @param {Array<{x: number, y: number, z: number}>} points 두 지점
         * @throws {Error} 좌표가 유효하지 않거나 측정을 준비하지 못한 경우
         */
        addCoordinates(points) {
            validateCoordinates(points);
            createMeasurement();
            // @example-code:start depth.coordinates
            try {current.analysis.getResultFromCoordinate(points[0], points[1]);}
            catch (error) {stop(false); notify(); throw error;}
            // @example-code:end depth.coordinates
        },
        /**
         * 완료 측정 한 건을 삭제합니다.
         *
         * @param {string} id 측정 식별자
         */
        remove(id) {const entry = records.get(id); if (entry && !disposed) {removeEntry(entry); records.delete(id); notify();}},
        /** 예제의 진행 중 측정과 완료 결과를 모두 정리합니다. */
        clear() {if (!disposed) {stop(false); records.forEach(removeEntry); records.clear(); sequence = 0; message = '측정을 모두 지웠습니다.'; notify();}},
        /**
         * 가이드라인 유형을 지정합니다.
         *
         * @param {'base'|'extensions'} value 유형
         * @throws {Error} 지원하지 않는 유형인 경우
         */
        setType(value) {if (!['base', 'extensions'].includes(value)) throw new Error('지원하지 않는 가이드라인입니다.'); mode = value; if (current) {current.mode = value; current.analysis.setType(value);} notify();},
        /**
         * 클릭 대상의 모델 종류를 지정합니다.
         *
         * @param {'basic'|'u3f'|'wfs'} value 대상 종류
         * @throws {Error} 지원하지 않는 대상인 경우
         */
        setTarget(value) {if (!['basic', 'u3f', 'wfs'].includes(value)) throw new Error('지원하지 않는 측정 대상입니다.'); target = value; targetWarning = ''; if (current) applyTarget(current.analysis); notify();},
        /**
         * 지형 고도·수직 거리·지점 고도·구간 거리 라벨을 전환합니다.
         *
         * @param {Array<boolean>} values 네 종류의 표시 여부
         * @throws {Error} 네 개의 불리언 값이 아닌 경우
         */
        setLabels(values) {
            if (!Array.isArray(values) || values.length !== 4 || values.some(value => typeof value !== 'boolean')) throw new Error('네 종류의 라벨 표시 여부가 필요합니다.');
            labels = [...values];
            // @example-code:start depth.labels
            if (current) current.analysis.setLabelVisibility([...labels]);
            records.forEach(entry => entry.analysis.setLabelVisibility([...labels]));
            // @example-code:end depth.labels
            notify();
        },
        setLayerVisible,
        /**
         * 지하 보기를 전환합니다.
         *
         * @param {boolean} enabled 사용 여부
         */
        setUnderground(enabled) {underground = enabled; app.setUnderGroundMode(enabled); notify();},
        /**
         * 이미지·모델 전역 불투명도를 설정합니다.
         *
         * @param {'image'|'model'} kind 대상
         * @param {boolean} enabled 사용 여부
         * @param {number} value 불투명도(0~1)
         * @throws {Error} 대상 또는 값이 잘못된 경우
         */
        setOpacity(kind, enabled, value) {
            if (!Object.hasOwn(opacity, kind) || !Number.isFinite(value) || value < 0 || value > 1) throw new Error('불투명도는 0부터 1 사이의 숫자여야 합니다.');
            const suffix = kind === 'image' ? 'ImageLayers' : 'ModelLayers';
            // @example-code:start depth.opacity
            app['setEnableOpacity' + suffix](enabled);
            app['setOpacity' + suffix](value);
            // @example-code:end depth.opacity
            opacity[kind] = {enabled, value}; notify();
        },
        /** @returns {object} 측정·모델·설정의 현재 상태 */
        readState() {
            return {drawing: Boolean(current), message, mode, target, targetWarning, labels: [...labels], underground, opacity: structuredClone(opacity),
                layers: MODEL_LAYERS.map(definition => {const entry = layers.get(definition.id); return {...definition,
                    visible: entry?.visible ?? false, status: entry?.status ?? 'idle', error: entry?.error ?? ''};}),
                results: [...records].flatMap(([id, entry]) => entry.analysis.getDistanceList().map(key => {
                    const result = entry.analysis.getDistanceObject(String(key));
                    return {id, number: entry.number, mode: entry.mode, length: result?.length,
                        points: (Array.isArray(result?.points) ? result.points : []).map(point => ({x: point.x, y: point.y, z: point.z, fromTerrain: point.fromTerrain, fromPrePoint: point.fromPrePoint}))};
                }))};
        },
        /**
         * 예제 화면의 상태 변경을 구독합니다.
         *
         * @param {function(): void} listener 갱신 함수
         * @returns {function(): void} 구독 해제 함수
         */
        subscribe(listener) {listeners.add(listener); return () => listeners.delete(listener);},
        /** 예제 소유 자원만 해제하고 공통 지도 설정을 복원합니다. */
        dispose() {
            if (disposed) return;
            if (!app.isDisposed()) {stop(false); records.forEach(removeEntry);}
            current = undefined; records.clear();
            disposed = true;
            listeners.clear();
            for (const entry of layers.values()) {
                if (app.isDisposed()) break;
                if (entry.owned && app.getLayerByName(entry.layer.getName()) === entry.layer) app.removeLayer(entry.layer.getName());
                else if (!entry.owned) entry.layer.show(entry.originalVisible);
            }
            layers.clear();
            if (!app.isDisposed()) {
                for (const [kind, value] of Object.entries(originalOpacity)) {
                    const suffix = kind === 'image' ? 'ImageLayers' : 'ModelLayers';
                    app['setEnableOpacity' + suffix](value.enabled); app['setOpacity' + suffix](value.value);
                }
                app.setUnderGroundMode(originalUnderground);
            }
        }
    };
    example.setUnderground(true);
    example.setOpacity('image', true, 0.5);
    for (const definition of MODEL_LAYERS) setLayerVisible(definition.id, true).catch(error => {
        if (!layers.has(definition.id)) {message = definition.label + ' 생성 실패: ' + String(error); notify();}
    });
    return example;
}

/**
 * 편집기 재실행과 페이지 종료 때 예제 소유 자원을 정리합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {{dispose: function(): void}} example 예제 동작
 */
export function dispose(context, example) {example.dispose();}
