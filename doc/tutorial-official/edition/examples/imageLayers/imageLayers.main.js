/**
 * 이미지 레이어를 직접 생성하고 지도에 추가한 뒤 위성지도를 표시합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 실행 컨텍스트
 * @returns {Promise<Record<string, unknown>>} 생성한 레이어와 초기 표시 작업
 */
export async function initialize(context) {
    const app = context.app;
    const sources = context.layerInfo.baseLayers;
    const layers = {};

    try {
        layers.satellite = new GeOnDT.image.U3dImageXYZLayer({
            name: 'image-example-satellite',
            baseUrl: sources.satellite.baseurl,
            reverseY: true,
            renderOrder: 0
        });
        layers.base = new GeOnDT.image.U3dImageXYZLayer({
            name: 'image-example-base',
            baseUrl: sources.base.baseurl,
            reverseY: true,
            renderOrder: 1
        });
        layers.hybrid = new GeOnDT.image.U3dImageXYZLayer({
            name: 'image-example-hybrid',
            baseUrl: sources.hybrid.baseurl,
            reverseY: true,
            transparent: true,
            renderOrder: 2
        });
        layers.osm = new GeOnDT.image.U3dImageXYZLayer({
            name: 'image-example-osm',
            baseUrl: sources.osm.baseurl,
            reverseY: true,
            transparent: true,
            renderOrder: 3
        });
        layers.google = new GeOnDT.image.U3dImageXYZLayer({
            name: 'image-example-google',
            baseUrl: sources.google.baseurl,
            reverseY: true,
            transparent: true,
            renderOrder: 4
        });

        for (const layer of Object.values(layers)) app.addLayer(layer);
        await Promise.all(Object.values(layers).map(layer => layer.ready));

        app.setNameBaseLayer(layers.satellite.getName());
        const initialVisibility = Promise.resolve(app.showLayer(layers.satellite.getName(), true));
        // 타일 로딩을 기다리는 동안에도 사용자가 다른 레이어를 켜고 끌 수 있게 합니다.
        initialVisibility.catch(error => {
            if (!layers.satellite.isDisposed()) console.error('위성지도 표시 실패:', error);
        });
        return {layers, initialVisibility};
    } catch (error) {
        await dispose(context, {layers});
        throw error;
    }
}

/**
 * 예제가 직접 만든 이미지 레이어를 지도에서 제거하고 해제합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 실행 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 * @returns {Promise<void>} 레이어 정리 완료
 */
export async function dispose(context, example) {
    for (const layer of Object.values(example.layers)) {
        if (context.app.getLayerByName(layer.getName()) === layer) context.app.removeLayer(layer.getName());
        else if (!layer.isDisposed()) await layer.dispose();
    }
}
