/**
 * 자동 이관된 기존 예제 기능을 Common Runtime에서 실행합니다.
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {Promise<Record<string, unknown>>} 예제 상태
 */
export async function initialize(context) {

    //라이센스 인증
            const __runLegacyReadyCallback = function () {
                //지도 초기화
                var appName = 'app1';
                var indoorLayer = undefined;
                let indoorModel;
                // SEMA.3ds의 로컬 좌표를 사용해 모델 배치가 바뀌어도 같은 방을 가리킵니다.
                const roomCenters = {
                    Room1: {x: -19.98, y: -5.07},
                    Room2: {x: 19.5, y: 1},
                    Room3: {x: 19.98, y: -9.87}
                };
                const roomFloorZ = -5.277;
    
    
                const serverURL = 'https://3d.geon.kr/';
                const API_KEY = 'YKAFjxVvNJEA/S1xcEjprW49M6wQSAva3PC7u3KHJxrZ3ZaTVfN40QdiqzAYrFf5';
    
    
                window.app = context.app;

                // app 환경 설정
                app.enableShadowMap(false);
                app.setZoomSpeed(0.4);
                app.setPanSpeed(0.4);
                app.getMapControl().getFactor().interMoveSpeed = 10;

                const {CONTROL_TYPE, CONTROL_CASE} = GeOnDT.constant;
                // 앵커를 고정하는 팬 이동에는 panSpeed가 적용되지 않습니다.
                app.getMapControl().setControlType(CONTROL_TYPE.NON_ANCHOR, CONTROL_CASE.PAN);
                app.createloadingBar('load');
               // app.setPanMode('map');
                app.setIntensityLight(1.1);
                //app.setHomePosition( 126.97377522339187,37.5641109799533, 85.85577755353984, 2, 60); //경도, 위도, 높이, 방위각, 고도각
                app.updateHomePosition();
                // 드론 레이어 생성
                //   createSEMA('sema');

                function setRoadUrl(name) {
                    var promise = $.Deferred();
                    getRegisteredComponent(name).then((result) => {
                        const info = result.params.data;
                        //  let joinList=[info.baseUrl,info.fileName];
                        let metaPath = info.metaPath;
                        let xmlUrl = dataServerUrl + metaPath;
                        let indoorName = info.name;
                        //  let roadImageURL = joinList.join('/');
                        let baseUrl = info.baseUrl;
    
                        app._mapControl.minDistance = 0;
                        var opt = {
                            baseurl: baseUrl,
                            name: indoorName,
                            xmlurl: xmlUrl,
                            // needdownmodelxml: true,
                            // uselod: true,
                            type: "model",
                            ext: "3ds",
                            drawline: false,
                            backgroudlight: false,
                            needtexture: true,
                            needxml: true,
                            needdownmodelxml: true,
                            listmodel: [],
                            scale: info.metaData.scale,
                            rotation: info.metaData.rotation,
                            location: info.metaData.location,
                            boundingBox: info.metaData.boundingBox,
    
                            side: Union3D.UDEF.DoubleSide,
                            containMetaData:false,
                            useWalkMode: true // 보행모드 사용 여부
                        };
    
                        promise.resolve(opt);
                        console.log(opt);
                    });
                    return promise;
                }
    
                //서버에 등록된 레이어의 정보를 가져옵니다.
                function getRegisteredComponent(name) {
                    return $.ajax({
                        url: serverURL + 'v1/layer/' + name,
                        beforeSend: function (xhr) {
                            xhr.setRequestHeader('User-Authorization', API_KEY);
                        }
                    });
                }
    
                var indoorName = 'sema' // 서버 등록시 작성한 name
                var layer
                setRoadUrl(indoorName).then((opt) => {
                    var optlayer = {
                        node: 1,
                        name: 'layer1', //+ layer 이름
                        baseurl: layerInfo.model.semaurl,  //+ indoor 데이터 경로의 기본 URL, *필수 입력
                        fileName: layerInfo.model.semaname, //+ 저장된 파일의 이름
                        ext: '3ds'
                    };
                    opt.listmodel.push(optlayer);
                    layer = app.createTdsModelLayer(opt);
    
                    window.layerObject = layer;
                    layer.ready.then(function (TDSLayer) {
                        indoorModel = TDSLayer.getGroupMeshes()?.[0];
                        app.endloadingBar(100);
                        app.fitLayerExtent(indoorName);
    
                        app.showLayer(indoorName, true);
    
                    }).catch(error => {
                        console.error('레이어 초기화 후 처리 중 오류가 발생했습니다.', error);
                    });
                });
    
                //+ 방 버튼을 누르면 방 중앙으로 이동해 보행 모드로 둘러봅니다.
                function moveToRoom({x, y}) {
                    if (!indoorModel) return;

                    const position = indoorModel.localToWorld(indoorModel.position.clone().set(x, y, roomFloorZ));
                    // 보행 컨트롤이 수용하는 월드 높이의 최솟값은 2입니다.
                    position.z = Math.max(2, position.z + 2);
                    position.rotateX = 0;
                    const target = position.clone();
                    target.y += 1;

                    if (app.getMode() === 12) {
                        app._walkControl.tween?.stop();
                        app._walkControl.flyToPositionEx(position, target);
                        return;
                    }
                    app.setWalkMode(position, target, position.z);
                }

                $('#exhibit1').on('click', () => moveToRoom(roomCenters.Room1));
                $('#exhibit2').on('click', () => moveToRoom(roomCenters.Room2));
                $('#exhibit3').on('click', () => moveToRoom(roomCenters.Room3));
                //+ [3인칭 전환] 현재 보행 시점에서 지도 조작을 시작합니다.
                $('#third').on('click', function () {
                    if (app.getMode() === 12) {
                        app._walkControl.tween?.stop();
                        const camera = app.getCamera();
                        const mapControl = app.getMapControl();
                        const target = camera.getWorldDirection(camera.position.clone()).multiplyScalar(10).add(camera.position);

                        // 지도 컨트롤을 활성화하면 저장된 시점을 복원합니다.
                        mapControl.position0.copy(camera.position);
                        mapControl.target0.copy(target);
                    }
                    app.setPanMode();
                });
    
    
            };

    await __runLegacyReadyCallback();
    return {app: context.app};
}

/**
 * 자동 이관 예제의 Lifecycle 정리 함수를 호출합니다.
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 */
export async function dispose(context, example) {
    if (example && typeof example.dispose === 'function') example.dispose();
}
