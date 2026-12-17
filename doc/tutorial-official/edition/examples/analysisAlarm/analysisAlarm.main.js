/**
 * 알람 분석과 여의도 건물 레이어를 준비합니다.
 * @param {GeOnDTExampleContext} context 지도와 공통 도구를 제공하는 예제 실행 환경
 * @returns {Promise<{app: U3dApp, analy: UAnalyAlarm, runAlarm: Function}>} 화면에서 사용할 분석 객체와 실행 함수
 */
export async function initialize(context) {
    const {resolveDataProxyOptions} = globalThis.GeOnDT_Proxy;
    const app = context.app;
    app.createloadingBar('load');
    app.endloadingBar();

    const analy = app.getAnalysis('Alarm');
    analy.setCursorImage('./image/alarmArrow.png');
    window.app = app;
    window.analy = analy;
    window.metalayers = {};
    createU3fModelLayers();

    /**
     * 개별 알람과 선택알람 모두 실행할 때 현재 모델을 다시 조회합니다.
     * 화면을 벗어났다가 돌아오면 같은 건물이라도 메시가 교체될 수 있습니다.
     * @param {string} id 건물의 전체 UID, 그룹 이름 또는 POI 번호
     * @param {{count: number, speed: number, type: string, color?: string}} settings 한 행에서 읽은 재생 설정
     */
    function runAlarm(id, {count, speed, type, color}) {
        const kind = analy.getInstanceType(id);
        if (kind === 'POI') {
            analy.alarmSetData(id, count, speed, type);
            return;
        }

        const model = analy.findModel(id);
        if (!model) return;

        // 외곽선 파동은 외곽선을 유지하면서 윤곽의 모양만 바꿉니다.
        if (type === 'bounce') {
            analy.setModelSelectType('outline', {mode: Union3D.effect.U3dObjectBarrier.MODE.BOUNCE});
        } else {
            analy.setModelSelectType(type);
        }
        // 그룹은 분석기가 복원한 자식 메시를 사용해야 영역 선택 범위가 유지됩니다.
        const targets = kind === 'group' ? model.children : model;
        analy.modelFlickerMode(targets, count, speed, color);
    }

    return {app, analy, runAlarm};

    /** 서비스에서 발행 중인 U3F 레이어를 기존 그룹에 연결합니다. */
    function createU3fModelLayers() {
        try {
            const modelayers = app.createGroupLayer({
                maxlevel: 19,
                minlevel: 17,
                name: 'u3f'
            });
            // 레이어 목록을 조회하고 발행 중인 모델만 요청합니다.
            $.ajax({
                url: modelU3fURL,
                crossDomain: true,
                beforeSend: function (xhr) {
                    xhr.setRequestHeader('User-Authorization', trdDimAPIKey);
                    xhr.setRequestHeader('Content-Type', 'application/json;charset=UTF-8');
                },
                error: function (e) {
                    console.info(e);
                }
            }).then(function (result) {
                let infos = result.params.data;
                for (let i = 0; i < infos.length; i++) {
                    let info = infos[i];
                    /* 레이어 목록 중 발행중인 레이어만 요청 */
                    if (info.state === "ACTIVE") {
                        let baseName = info.fileName;
                        if(!baseName || baseName ==='')
                            baseName = info.name;
                        let options = resolveDataProxyOptions({
                            name: info.name,
                            basename: baseName,
                            baseurl: info.baseUrl,
                            useproxy: false,
                            minlevel: info.metaData.minLevel,
                            maxlevel: info.metaData.maxLevel,
                            compressmodel: true,
                            isShareMaterial: false,
                            makeU3FPackage: 1
                        }, window.location.origin);
                        let subLayer = app.create3DFModelLayer(options);
                        if(subLayer){
                            subLayer.ready.then(function (layer) {
                                modelayers.addLayer(subLayer);
                                if(i === infos.length -1){
                                    console.log("u3f model layer load");
                                    app.showLayer(modelayers.getName(),true);
                                }
                            }).catch(function (layer) {

                            });
                        }
                    }
                    window.metalayers[info.name] = info;
                }
            })
        } catch (localBuldError) {
            console.log('Initialize Error Message : ' + localBuldError);
        }
    }
}

/**
 * 예제를 다시 실행할 때 이전 알람의 예약과 선택을 정리합니다.
 * @param {GeOnDTExampleContext} context 예제 실행 환경
 * @param {{analy: UAnalyAlarm}} example 초기화할 때 연결한 알람 분석
 */
export async function dispose(context, example) {
    example.analy.deactive();
    await example.analy.removeAllAlarm();
}
