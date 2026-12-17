/**
 * 공통 지도에 3D Tiles 건물 레이어의 표시·이동·삭제 기능을 연결합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {Promise<Record<string, unknown>>} 예제 상태와 자원 정리 함수
 */
export async function initialize(context) {
    const app = context.app;
    const root = context.elements.root;
    const engine = globalThis.Union3D || globalThis.GeOnDT;
    const proxyUrl = window.location.hostname !== 'localhost' ? './proxy.jsp?url=' : '';
    const layerOptions = {
        vworld_model: {
            url: globalThis.layerInfo.model.vworldtilesurl,
            apiKey: '',
            position: {x: 126.978, y: 37.565, z: 600, rotateX: 2, rotateY: 60}
        },
        magog_model: {
            url: proxyUrl + 'https://skymaps.co.kr/map/tileset/magok_sim_25_draco/tileset.json',
            apiKey: '?api_key=66dd0019-905a-4d66-a0b7-eed7c418dbf0&api_key=66dd0019-905a-4d66-a0b7-eed7c418dbf0',
            position: {x: 126.825, y: 37.569, z: 800, rotateX: 2, rotateY: 30},
            heightOffset: 5
        },
        gang_model: {
            url: proxyUrl + 'https://skymaps.co.kr/map/tileset/gangnam/tileset.json',
            apiKey: '?api_key=66dd0019-905a-4d66-a0b7-eed7c418dbf0&api_key=66dd0019-905a-4d66-a0b7-eed7c418dbf0',
            position: {x: 127.036, y: 37.502, z: 400, rotateX: 60, rotateY: 50},
            heightOffset: 5
        },
        go_model: {
            url: proxyUrl + 'https://skymaps.co.kr/map/tileset/goyang2016_sim_25_75_draco/tileset.json',
            apiKey: '?api_key=66dd0019-905a-4d66-a0b7-eed7c418dbf0&api_key=66dd0019-905a-4d66-a0b7-eed7c418dbf0',
            position: {x: 126.783, y: 37.657, z: 500, rotateX: 2, rotateY: 30},
            heightOffset: 5
        },
        yangju_test_model: {
            url: `${GeOnDT_Proxy_Prefix}/data/3dtiles/Test_3Dtiles_ECEF/Test_3Dtiles_ECEF.json`,
            ext: '.glb',
            position: {x: 127.10606941733896, y: 37.84537931406979, z: 500, rotateX: 0, rotateY: 70},
            viewSizeOffset: 10,
            maximumScreenSpaceError: 16
        },
        server_model: {
            url: 'https://3d.geon.kr/v1/layer/magog-drone',
            apiKey: '',
            position: {x: 126.783, y: 37.657, z: 500, rotateX: 2, rotateY: 30}
        },
        server_busan_model: {
            url: `${GeOnDT_Proxy_Prefix}/dt-data/3dtiles/busan/tileset.json`,
            apiKey: '',
            position: {x: 129.173, y: 35.176142, z: 350, rotateX: 0, rotateY: 60}
        },
        bim_model: {
            url: `${GeOnDT_Proxy_Prefix}/dt-data/bim/FME_3DTiles_z100/tileset.json`,
            apiKey: '',
            position: {x: 126.978, y: 37.565, z: 600, rotateX: 2, rotateY: 60}
        },
        i3dm_model_1: {
            url: `${GeOnDT_Proxy_Prefix}/dt-data/3dtiles/SW124_01/tileset.json`,
            ext: '.i3dm',
            apiKey: '',
            position: {x: 126.4948, y: 37.2127, z: 600, rotateX: 2, rotateY: 60}

        },
        i3dm_model_2: {
            url: `${GeOnDT_Proxy_Prefix}/dt-data/3dtiles/SW124_02/tileset.json`,
            ext: '.i3dm',
            apiKey: '',
            position: {x: 126.4948, y: 37.2127, z: 600, rotateX: 2, rotateY: 60}
        },

        cmpt_model_1: {
            url: `${GeOnDT_Proxy_Prefix}/dt-data/3dtiles/gwang2_cmpt/tileset.json`,
            ext: '.cmpt',
            apiKey: '',
            position: {x: 126.4948, y: 37.2127, z: 600, rotateX: 2, rotateY: 60}
        },
    };

    const layers = new Map();

    async function createTilesLayer(name, checkbox) {
        const options = layerOptions[name];
        const request = {layer: null, ready: false, controller: new AbortController()};
        layers.set(name, request);

        try {
            // I3DM 타일의 외부 GLB 경로를 해석하려면 기준 URL에 원점이 필요합니다.
            let baseUrl = options.url.startsWith('/')
                ? new URL(options.url, window.location.origin).href
                : options.url;
            if (name === 'server_model') {
                const response = await fetch(baseUrl, {
                    headers: {
                        'User-Authorization': globalThis.trdDimAPIKey,
                        'Content-Type': 'application/json;charset=UTF-8'
                    },
                    signal: request.controller.signal
                });
                if (!response.ok) throw new Error('서버 건물 정보 조회 실패: ' + response.status);
                const result = await response.json();
                const data = result.params?.data;
                if (data?.type !== '3dtiles' || data.metaData?.srs !== 'EPSG:4978'
                    || !Array.isArray(data.metaData.boundingVolume) || data.metaData.boundingVolume.length !== 4
                    || typeof data.baseUrl !== 'string' || !data.baseUrl.trim()
                    || data.metaData.geometricError === undefined) {
                    throw new Error('서버 건물 정보의 3D Tiles 형식이 올바르지 않습니다.');
                }
                const directory = new URL(data.baseUrl, window.location.origin);
                directory.pathname = directory.pathname.replace(/\/+$/, '') + '/';
                const metadata = data.metaPath && URL.canParse(data.metaPath, directory) ? new URL(data.metaPath, directory) : null;
                const fileName = (typeof data.fileName === 'string' && data.fileName.trim()) || metadata?.pathname.split('/').pop();
                if (!fileName) throw new Error('서버 응답에 타일셋 파일명이 없습니다.');
                const tileset = new URL('./' + fileName, directory);
                tileset.search ||= metadata?.search || directory.search;
                tileset.hash ||= metadata?.hash || directory.hash;
                const {resolveDataProxyUrl} = globalThis.GeOnDT_Proxy;
                baseUrl = resolveDataProxyUrl(tileset, window.location.origin);
            }

            // 삭제하거나 다시 생성한 요청의 응답은 현재 레이어에 적용하지 않습니다.
            if (layers.get(name) !== request) return;
            const layer = new engine.model.U3dModelTilesLayer({
                name,
                useProxy: false,
                baseUrl,
                ext: options.ext || '.b3dm',
                apiKey: options.apiKey,
                useBox: false,
                viewSizeOffset: options.viewSizeOffset ?? 1.5,
                maximumScreenSpaceError: options.maximumScreenSpaceError ?? 32,
                heightOffset: options.heightOffset ?? 0
            });
            request.layer = layer;
            app.addLayer(layer);
            await layer.ready;
            if (layers.get(name) !== request) return;
            request.ready = true;

            if (name === 'server_model') {
                const position = layer.getCenterGeographic();
                options.position = {x: position.x, y: position.y, z: 800, rotateX: 2, rotateY: 30};
            }

            // 로딩 중 체크를 해제했다면 완료 후에도 숨기고 카메라를 이동하지 않습니다.
            await app.showLayer(name, checkbox.checked);
            if (layers.get(name) === request && checkbox.checked) {
                if (name === 'server_busan_model') {
                    // 부산 타일셋의 계산된 범위 대신 예제에 등록된 카메라 위치를 사용합니다.
                    const {x, y, z, rotateX, rotateY} = options.position;
                    app.setCameraGeographicPosition(x, y, z, rotateX, rotateY);
                    app.updateFrustum();
                    return;
                }
                await app.fitLayerExtent(name, false, 700).catch(error => {
                    console.error(name + ' 건물 레이어로 이동하지 못했습니다.', error);
                });
            }
        } catch (error) {
            if (layers.get(name) !== request) return;
            checkbox.checked = false;
            removeLayer(name);
            console.error(name + ' 건물 레이어를 불러오지 못했습니다.', error);
        }
    }

    function removeLayer(name) {
        const request = layers.get(name);
        if (!request) return;
        layers.delete(name);
        request.controller.abort();
        if (request.layer) app.removeLayer(name);
    }

    function onLayerChange(event) {
        const checkbox = event.target;
        if (!checkbox.matches('.model-layer-toggle input[type=checkbox]')) return;
        const name = checkbox.getAttribute('target');
        if (!layerOptions[name]) return;
        const request = layers.get(name);
        if (!request) {
            if (checkbox.checked) void createTilesLayer(name, checkbox);
            return;
        }
        if (request.ready) {
            app.showLayer(name, checkbox.checked).catch(error => {
                console.error(name + ' 건물 레이어 표시 변경에 실패했습니다.', error);
            });
        }
    }

    function onLayerClick(event) {
        const button = event.target.closest('.model-layer-row button');
        if (!button || !root.contains(button)) return;
        const checkbox = button.closest('.model-layer-row').querySelector('input[type=checkbox]');
        const name = checkbox.getAttribute('target');
        if (!layerOptions[name]) return;
        if (button.classList.contains('delete')) {
            checkbox.checked = false;
            removeLayer(name);
        } else if (button.classList.contains('move')) {
            const position = layerOptions[name].position;
            app.setCameraGeographicPosition(position.x, position.y, position.z, position.rotateX, position.rotateY, 4000);
        }
    }

    root.addEventListener('change', onLayerChange);
    root.addEventListener('click', onLayerClick);

    return {
        app,
        /** 공통 레이어를 보존하고 예제가 등록한 이벤트와 건물 레이어만 정리합니다. */
        dispose() {
            root.removeEventListener('change', onLayerChange);
            root.removeEventListener('click', onLayerClick);
            for (const name of layers.keys()) removeLayer(name);
        }
    };
}

/**
 * 예제가 등록한 이벤트와 건물 레이어를 정리합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 */
export async function dispose(context, example) {
    example.dispose();
}
