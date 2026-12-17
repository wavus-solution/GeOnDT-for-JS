const PARTICLE_NAME = 'GRID_PARTICLE_SAMPLE';
const PARTICLE_LIMITS = [0.001, 0.005, 0.015, 0.02, 0.035, 0.07, 0.09, 0.1];
const PARTICLE_OPACITY = [0.01, 0.05, 0.1, 0.3, 0.3, 0.3, 0.4, 0.6];
const BOX_LIMITS = [5, 15, 20, 30, 40, 50, 150, 1000];
const BOX_OPACITY = [0.1, 0.2, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
const MESH_COLORS = {
    0: '#4474a0', 100: '#449da0', 250: '#68ad3d', 400: '#84ad3d',
    550: '#bcab3c', 700: '#c1712c', 850: '#b24924', 1000: '#b10026'
};

function createLegend(colors) {
    return ({type, value, allocation}) => {
        if (type === 'mesh') return MESH_COLORS;
        if (!allocation) {
            const index = BOX_LIMITS.findLastIndex(limit => value > limit);
            return index < 0 ? {color: '#000000', opacity: 0.1}
                : {color: colors[index], opacity: BOX_OPACITY[index]};
        }
        const index = Math.max(0, PARTICLE_LIMITS.findLastIndex(limit => allocation > limit));
        return {color: colors[index], opacity: PARTICLE_OPACITY[index]};
    };
}

/** @param {GeOnDTExampleContext} context 공통 지도와 예제 런타임 */
export async function initialize(context) {
    const {app} = context;
    // @example-code:start spread.load
    const extensionUrl = new URL('/extension/GESpreadObject/GESpreadObject.js', document.baseURI).href;
    await import(/* @vite-ignore */ extensionUrl);
    const analysis = app.getAnalysis('Particle');
    // @example-code:end spread.load
    if (typeof analysis?.createGridMesh !== 'function') {
        throw new Error('GESpreadObject 확장을 연결하지 못했습니다.');
    }

    const sample = GeOnDT.UDefaultSource.POLLUTION_DEGREE_DATA;
    const legendColors = [];
    const options = {
        name: PARTICLE_NAME,
        type: 'grid',
        data: [structuredClone(sample)],
        legend: createLegend(legendColors),
        gridMode: 'spread',
        particleImage: `${GeOnDT_Proxy_Prefix}/dt-data/poi_image/cloud1.png`,
        position: {x: 0, y: 0, z: 0},
        positionSpread: {x: 0, y: 0, z: 0},
        velocityBase: {x: 0, y: 0, z: 0},
        velocitySpread: {x: 0, y: 0, z: 0},
        acceleration: {x: 0, y: 0, z: 0},
        angleBase: 0,
        angleSpread: 180,
        angleVelocityBase: 0,
        angleVelocitySpread: 15,
        opacityTween: [[0, 5, 20], [0.1, 0.9, 0]],
        colorTween: [[0, 20], [0xd73027, 0xffffbf]],
        sizeTween: [[0, 5, 20], [50, 180, 550]],
        particlesPerSecond: 200,
        particleDeathAge: 50,
        emitterDeathAge: 10000,
        gridMeshMaxHeight: GeOnDT.UDefaultSource.POLLUTION_DEGREE_MAX_DATA,
        gridMeshOpacity: 1,
        gridMeshRatio: 1,
        gridMeshLogConstant: 1000,
        gridBoxMaxHeight: 1000,
        gridBoxColor: 0x4474a0,
        gridBoxOpacity: 0.6,
        gridBoxLineColor: 0x000000,
        arrowHelperColor: '#ffffff',
        arrowHelperOpacity: 1,
        arrowLength: 10
    };
    const model = new GeOnDT.model.U3dModelTilesLayer({
        name: 'ulsanTilesV5_left',
        baseUrl: `${GeOnDT_Proxy_Prefix}/dt-data/3dtiles/ulsan_tiles_v5/left/tileset.json`,
        viewSizeOffset: 1,
        cacheSize: 1000
    });
    let disposed = false;
    app.addLayer(model);
    model.ready.then(() => {
        if (!disposed) return app.showLayer(model.getName(), true);
    }).catch(error => {
        if (!disposed) console.warn('울산 3D Tiles를 표시하지 못했습니다.', error);
    });

    let overlay;
    let selectionListener;
    let arrowGroups = [];
    let boxGroups = [];
    let gridVisible = false;
    let arrowsVisible = false;
    let boxesVisible = false;
    let meshVisible = false;
    let targetIndex = '';
    let createdMeshes = 0;

    function setTarget(index) {
        targetIndex = index;
        for (const groups of [arrowGroups, boxGroups]) {
            groups.forEach((group, groupIndex) => {
                if (group) group.visible = index === '' || groupIndex === Number(index);
            });
        }
    }

    function setGrid(visible) {
        gridVisible = visible;
        if (visible && !analysis.getGridHelper()) analysis.createGridHelper(options);
        analysis.showGridHelper(visible);
    }

    function setArrows(visible) {
        arrowsVisible = visible;
        // @example-code:start spread.helpers
        analysis.removeGridArrowHelper(PARTICLE_NAME);
        arrowGroups = visible ? analysis.createGridArrowHelper(options) ?? [] : [];
        // @example-code:end spread.helpers
        setTarget(targetIndex);
    }

    function setBoxes(visible) {
        boxesVisible = visible;
        analysis.removeGridBox(PARTICLE_NAME);
        boxGroups = visible ? analysis.createGridBox(options) ?? [] : [];
        setTarget(targetIndex);
    }

    function clearSelection() {
        if (overlay) app.removeOverlay(overlay);
        overlay = undefined;
        analysis.removeAllGridMeshHighlight();
        analysis.removeRangeHelper();
    }

    function removeMeshes() {
        while (createdMeshes > 0) {
            analysis.removeGridMesh(PARTICLE_NAME);
            createdMeshes--;
        }
    }

    function setMesh(visible) {
        meshVisible = visible;
        if (!visible) {
            analysis.setStopMorph();
            clearSelection();
        }
        // @example-code:start spread.mesh
        if (visible && !createdMeshes) {
            createdMeshes = analysis.createGridMesh(options).length;
        }
        analysis.showGridMesh(visible, PARTICLE_NAME);
        // @example-code:end spread.mesh
        if (visible) analysis.setGridMeshOpacity(options.gridMeshOpacity);
    }

    function createParticles(data, gridMode, colors) {
        if (data[0] === sample) {
            const {longitude, latitude, height} = context.config.home;
            app.setCameraGeographicPosition(longitude, latitude, height);
        }
        analysis.setStopMorph();
        clearSelection();
        removeMeshes();
        analysis.removeAllParticle();
        // 확장이 gridValue를 채우므로 사용자가 입력한 데이터와 SDK 기본 데이터를 복사합니다.
        options.data = structuredClone(data);
        for (const entry of options.data) {
            if (!Number.isFinite(entry.minGridHeight) || !Number.isFinite(entry.maxGridHeight)
                || entry.minGridHeight > entry.maxGridHeight) {
                entry.minGridHeight = entry.grid.reduce((min, value) => Math.min(min, value), Infinity);
                entry.maxGridHeight = entry.grid.reduce((max, value) => Math.max(max, value), -Infinity);
            }
        }
        const matchesSampleGrid = data.every(entry => entry.width === sample.width && entry.height === sample.height
            && entry.originX === sample.originX && entry.originY === sample.originY
            && entry.widthSize === sample.widthSize && entry.heightSize === sample.heightSize);
        options.gridMeshMaxHeight = matchesSampleGrid ? GeOnDT.UDefaultSource.POLLUTION_DEGREE_MAX_DATA : 1000;
        options.gridMode = gridMode;
        legendColors.splice(0, legendColors.length, ...colors);
        targetIndex = '';
        // @example-code:start spread.particles
        analysis.initialize(options);
        analysis.active();
        // @example-code:end spread.particles
        createdMeshes = data.length;
        setGrid(gridVisible);
        setArrows(arrowsVisible);
        setBoxes(boxesVisible);
        setMesh(meshVisible);
    }

    const clickKey = app.on('click', event => {
        if (!meshVisible) return;
        const hit = app.intersectAtPixel(event, false, true, analysis.getScene())?.find(({object}) =>
            object.name.includes(PARTICLE_NAME) && object.userData.gridData && !object.userData.isHighlightFace
        );
        if (!hit) return;
        clearSelection();
        // @example-code:start spread.select
        const results = analysis.getGridMeshDataAtPosition(hit.point.x, hit.point.y, true);
        const result = results?.[0];
        if (!result?.nearestPoint) return;
        const range = analysis.createRangeHelper(hit.object, result, hit.point, {sphereRadius: 20});
        // @example-code:end spread.select
        if (!range) return;

        let min = Infinity;
        let max = -Infinity;
        for (const value of result.gridKeyMap.values()) {
            if (!Number.isFinite(value)) continue;
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
        selectionListener?.({
            key: result.nearestPoint.key,
            position: app.vector3ToGeoGraphic(range.userData.maxPoint),
            value: hit.point.z - hit.object.position.z,
            min,
            max
        });
    });

    return {
        sample,
        createParticles,
        setGrid,
        setArrows,
        setBoxes,
        setMesh,
        setTarget,
        clearSelection,
        setLegend(colors) {
            legendColors.splice(0, legendColors.length, ...colors);
            if (boxesVisible) setBoxes(true);
        },
        start: () => analysis.setStart(PARTICLE_NAME),
        stop: () => analysis.setStop(PARTICLE_NAME),
        setTime: seconds => analysis.setTime(seconds, PARTICLE_NAME),
        setOpacity(value) {
            options.gridMeshOpacity = value;
            analysis.setGridMeshOpacity(value);
        },
        setMorphRange: (min, max) => analysis.setMorphRange(PARTICLE_NAME, min, max),
        startMorph: (duration, min, max) => analysis.setStartMorph(PARTICLE_NAME, duration, min, max),
        stopMorph: () => analysis.setStopMorph(),
        resetMorph: () => analysis.setResetMorph(PARTICLE_NAME),
        onSelection(listener) {
            selectionListener = listener;
        },
        showSelectionOverlay(element, position) {
            overlay = new GeOnDT.overlay.U3dOverlay({
                id: 'addonSpreadObject-selection',
                name: 'addonSpreadObject-selection',
                element,
                position,
                endPosition: position,
                anchor: [0.1, 0.8],
                useLine: true,
                lineColor: '#ff654d'
            });
            app.addOverlay(overlay);
            overlay.show();
        },
        dispose() {
            disposed = true;
            if (clickKey) app.unkey('click', clickKey);
            selectionListener = undefined;
            analysis.setStopMorph();
            clearSelection();
            removeMeshes();
            analysis.removeGridArrowHelper(PARTICLE_NAME);
            analysis.removeGridBox(PARTICLE_NAME);
            analysis.removeAllParticle();
            analysis.deactive();
            app.removeLayer(model.getName());
        }
    };
}

/**
 * @param {GeOnDTExampleContext} context 공통 지도와 예제 런타임
 * @param {Awaited<ReturnType<typeof initialize>>} example 현재 실행의 분석 자원
 */
export function dispose(context, example) {
    example?.dispose();
}
