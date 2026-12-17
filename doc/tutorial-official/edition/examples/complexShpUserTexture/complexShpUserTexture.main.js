const DEBUG_SUN_AMOUNT_TIMING = false;
const WALL_SAMPLE_SPACING_METERS = 3;

/**
 * 자동 이관된 기존 예제 기능을 Common Runtime에서 실행합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {Promise<Record<string, unknown>>} 예제 상태
 */
export async function initialize(context) {
    let exampleDisposed = false;
    let sunAmountRunning = false;
    let sunAmountYieldTimer = null;
    let resumeSunAmount = null;
    let cleanupSelection = null;

    /**
     * 진행률을 그릴 수 있도록 다음 브라우저 작업까지 분석을 양보합니다.
     *
     * @returns {Promise<void>} 분석을 이어갈 수 있을 때 완료되는 Promise
     */
    function yieldSunAmountWork() {
        return new Promise(resolve => {
            resumeSunAmount = resolve;
            sunAmountYieldTimer = setTimeout(() => {
                sunAmountYieldTimer = null;
                resumeSunAmount = null;
                resolve();
            }, 0);
        });
    }

    const homePositon = {lat: 126.9395, lon: 37.52, height: 450, left: 2, down: 60}
    
        $(document).on('mouseover', '.info-box', function () {
            $('.ex-explanation').show();
        });

    function openLeftMenu(isOpen) {
            if (isOpen) {
                $('#div-left-menu').css('width', '350px');
                $('.left-menu-bnt-img').css('rotate', '180deg');
                $('#analy-popup').show();
            } else {
                $('#div-left-menu').css('width', '0');
                $('.left-menu-bnt-img').css('rotate', '0deg');
                $('#analy-popup').hide();
            }
        }

    function updatePosData() {
            if (app === undefined) return;
    
            const info = app.getCameraState();
            const rad = info.azimuth;
            app.setRotationOverviewMap(rad);
            app.setGeoCenterToOverviewMap(info.center.x, info.center.y);
    
            //나침반 설정
            const value = 'rotate(' + -rad + 'rad)';
            $('#compass-image-id').css({transform: value});
    
            let deg = -rad * 180 / Math.PI;
            if (deg < 0) {
                deg += 360;
            }
            const angle = '각도: ' + deg.toFixed(0) + '°';
            $('#bottom-tbar-btn-angle').val(angle);
    
            const pos = '위경도: ' + parseFloat(info.center.y).toFixed(3) + '°, ' + parseFloat(info.center.x).toFixed(3) + '°';
            $('#bottom-tbar-btn-pos').val(pos);
    
            const height = '높이: ' + parseFloat(info.camera.z).toFixed(1) + 'm';
            $('#bottom-tbar-btn-height').val(height);
        }

    let ImageLayer = function (Union3D, app, opt) {
            this._type = "ImageLayer";
            this.layer = undefined;
            this._union3d = Union3D;
            this._app = app;
            this._name = opt.name;
            this.options = opt;
            this.ready = $.Deferred();
        }
        ImageLayer.prototype.create = function () {
            const existingLegacyLayer = this._app.getLayerByName?.(this._name);
            if (existingLegacyLayer) {
                this.layer = existingLegacyLayer;
                this.ready.resolve(existingLegacyLayer);
                return;
            }
            let self = this;
            if (self._name === 'emapbase') {
                self.layer = self._app.createEmapBaseLayer(this.options);
            } else if (self._name === 'emapsat') {
                self.layer = self._app.createEmapSatLayer(this.options);
            } else {
                self.layer = new self._union3d.image.U3dImageXYZLayer(this.options);
                self._app.addLayer(this.layer);
            }
            this.layer.ready.then(() => {
                self.ready.resolve();
            }).catch(function () {
                self.ready.reject();
            });
        }
        ImageLayer.prototype.show = function (isShow) {
            let promies = $.Deferred();
            console.log(this.options.name + " 레이어 가시화 " + (isShow ? "시작" : "종료"));
            this._app.showLayer(this.options.name, isShow).then(() => {
                promies.resolve();
            })
            this.isShow = isShow;
            return promies;
        }

    let HeightLayer = function (Union3D, app, opt) {
            this._type = "HeightLayer";
            this.layer = undefined;
            this._app = app;
            if (opt.rectangle === undefined)
                opt.rectangle = Union3D.UMathEngine.getGoogleRectangleDefine(3, 2, 2) //+ 구글맵 타일 인덱스 번호(x, y, 레벨)로 해당 타일의 영역정보를 반환하는 함수
            this.options = opt;
            this._name = opt.name;
            this.ready = $.Deferred();
        }
        HeightLayer.prototype.create = function () {
            const existingLegacyLayer = this._app.getLayerByName?.(this._name);
            if (existingLegacyLayer) {
                this.layer = existingLegacyLayer;
                this.ready.resolve(existingLegacyLayer);
                return;
            }
            let self = this;
            self.layer = this._app.createHeightXYZLayer(self.options);
            self.layer.ready.then(() => {
                self.ready.resolve();
            }).catch(function () {
                self.ready.reject();
            });
        }
        HeightLayer.prototype.show = function (isShow) {
            let promies = $.Deferred();
            console.log(this.options.name + " 레이어 가시화 " + (isShow ? "시작" : "종료"));
            this._app.showLayer(this.options.name, isShow).then(() => {
                promies.resolve();
            })
            this.isShow = isShow;
            return promies;
        }

    const LAYER_OPT = {
            satellite: {
                name: 'satellite',  //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                baseurl: "https://xdworld.vworld.kr/2d/Satellite/service/{z}/{x}/{-y}.jpeg", //+ 이미지 데이터 URL, *필수 입력
                reverseY: true //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
            },
            base: {
                name: 'base', //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                baseurl: "https://xdworld.vworld.kr/2d/Base/service/{z}/{x}/{-y}.png",  //+ 이미지 데이터 URL, *필수 입력
                reverseY: true, //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
                transparent: true //+ layer 투명화 여부
            },
            hybrid: {
                name: 'hybrid', //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                baseurl: "https://xdworld.vworld.kr/2d/Hybrid/service/{z}/{x}/{-y}.png",  //+ 이미지 데이터 URL, *필수 입력
                reverseY: true, //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
                transparent: true //+ layer 투명화 여부
            },
            osm: {
                name: 'osm', //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                baseurl: "https://tile.openstreetmap.org/{z}/{x}/{-y}.png", //+ 이미지 데이터 URL, *필수 입력
                reverseY: true, //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
                transparent: true, //+ layer 투명화 여부
            },
            google: {
                name: 'google',  //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                baseurl: context.layerInfo.baseLayers.google.baseurl,
                reverseY: true, //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
                transparent: true,  //+ layer 투명화 여부
            },
            korea_terrain: {
                name: 'korea_terrain', //+ 레이어 이름, defaultValue(opt.name, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}, *필수 입력
                baseurl: `${GeOnDT_Proxy_Prefix}/dt-data/dem/DEM_4/Korean_peninsula/`, //+ 고도 데이터 기본 URL, *필수 입력
                ext: '.umf', //+ 파일 확장자, *필수 입력
                reverseY: true, //+ X축 반전 여부, defaultValue(opt.reverseY, false)
                minlevel: 9,  //+ 가시화 최소 레벨
                maxlevel: 15, //+ 가시화 최대 레벨
                useproxy: false, //+ 프록시 사용 여부, defaultValue(opt.useproxy, faLse)
                maxprocess: 2, //+ process 최대값
                interpolationheight: true,  //+ 고도보간 기능 사용 여부
            }
        };
    
        let LayerList = function (Union3D, app) {
            return {
                //이미지레이어
                satellite: new ImageLayer(Union3D, app, LAYER_OPT.satellite),
                base: new ImageLayer(Union3D, app, LAYER_OPT.base),
                hybrid: new ImageLayer(Union3D, app, LAYER_OPT.hybrid),
                osm: new ImageLayer(Union3D, app, LAYER_OPT.osm),
                google: new ImageLayer(Union3D, app, LAYER_OPT.google),
    
                //고도레이어
                korea_terrain: new HeightLayer(Union3D, app, LAYER_OPT.korea_terrain)
            }
        }

    window.shpList = [];
    window.points = [];
        let textureList = [
            `${dataServerUrl}shp/image/buld/main_roof.png`,
            `${dataServerUrl}shp/image/buld/main_wall_none.png`,
            `${dataServerUrl}shp/image/buld/main_wall_window_s.png`,
            `${dataServerUrl}shp/image/buld/main_wall_window_L.png`,
            `${dataServerUrl}shp/image/buld/main_brand.png`
        ]
    
        const __runLegacyReadyCallback = async function () {
            //지도 기본 세팅///////////////////////////////////////
            window.app = context.app;
            app.setIntensityLight(0.8);
            app.setHomePosition(126.96581614997346, 37.523504862572274, 2000, 0, 45); //경도, 위도, 높이, 방위각, 고도각
            app.updateHomePosition();
    
            app.on('change', updatePosData);
            app.createloadingBar('load');
            app.loadingBar();
    
            //일조량 분석모드 생성
            const analy = app.getAnalysis("SunAmount");
            analy.active();
            analy.setMeasureRadius(10);
            //이미지 레이어 생성
            let layers = new LayerList(Union3D, app);
            let initLayerList = ['satellite', 'korea_terrain']
            initLayar(initLayerList);
    
            try {
                await loadShpFile(layerInfo.shp.buildings6);
            }catch(e){
                console.warn('설계 건물 데이터 로드 실패', e);
            }
    
            app.endloadingBar();
    
            let analyGizmoModel = app.getAnalysis('GizmoModel');
            analyGizmoModel.setTargetScene(app.getScene());
            let gizmoObject = undefined;
            let isGizmo = false;
            const editPanel = context.elements.root.querySelector('#building-edit-panel');
            const labelForm = editPanel.querySelector('.building-label-editor');
            const labelInput = labelForm.querySelector('#label');
            const labelButton = labelForm.querySelector('#label-apply');
            let editableBuildings = [];
    
            async function loadShpFile (url) {
                return new Promise((resolve, reject) => {
                    let lastIndex = url.lastIndexOf("/");
                    let lastString  = url.substring(lastIndex+1, url.length);
    
                    let name = "";
                    let dotIndex = lastString.lastIndexOf(".");
                    if(dotIndex > -1) {
                        name = lastString.substring(0, dotIndex);
                    }else {
                        name = lastString;
                    }
    
                    $.ajax({
                        url: url
                        , type: 'GET'
                        , async: true
                        , timeout: 15000
                        , processData: false
                        , contentType: false
                        , success: function (jsonObj) {
                            try {
                                if (typeof jsonObj === 'string') jsonObj = JSON.parse(jsonObj);
                                shpList.push({name, featureCollection: jsonObj});
                                resolve();
                            } catch (error) {
                                reject(error);
                            }
                        }
                        , error: function (request, status, error) {
                            reject(new Error(`건물 데이터 요청 실패: ${status}`, {cause: error}));
                        }
                    });
                });
    
            }
    
            $(document).on('click', '.input-showLayer:input[type=checkbox]', function (e) {
                const $checkbox = $(e.target);
                const name = $checkbox.attr('target');
                checkLayer(name, $checkbox[0].checked);
            });
    
            function checkLayer(name, checked) {
                if (checked) {
                    if (layers[name].layer === undefined) {
                        layers[name].create();
                    }
                    layers[name].show(true);
                } else {
                    layers[name].show(false);
                }
            }
    
            function initLayar(list) {
                const basename = list[0];
                Union3D.UDEF.createPromise((resolve) => {
                    list.forEach((name) => {
                        if (layers[name].layer === undefined) {
                            layers[name].create();
                            layers[name].ready.then(() => {
                                if (name === basename)
                                    app.setNameBaseLayer(name);
    
                                app.showLayer(name, true);
                                $('.input-showLayer:input[target=' + name + ']').prop("checked", true);
                            });
                        }
                    });
                    resolve(true);
                });
            }
    
            $('#choose').click(function () {
                $('#getfile').click();
            });
            let layerList = [];
            const sunAnalysisPointSources = new WeakMap();
            // undefined는 기본 건물을 아직 찾기 전이고, null은 기본 분석을 이미 사용했거나 취소한 상태입니다.
            let pendingDefaultAnalysisMesh;

            function clearPendingSunAnalysis() {
                points = [];
                if (pendingDefaultAnalysisMesh) pendingDefaultAnalysisMesh = null;
            }
    
            /**
             * 분석점의 건물과 로컬 좌표를 보관합니다.
             *
             * @param {import('three').Mesh} mesh 분석 대상 건물
             * @param {import('three').Vector3} point 면 콜백에서 계산한 분석점
             */
            function addSunAnalysisPoint(mesh, point) {
                // 층·재질 콜백의 정점은 로컬 정점에 mesh.position을 더한 값입니다.
                // 로컬 좌표를 보관하여 이후 지형 고도·이동·회전·스케일 변경을 반영합니다.
                sunAnalysisPointSources.set(point, {
                    mesh,
                    localPoint: point.clone().sub(mesh.position)
                });
                points.push(point);
            }
    
            /**
             * 현재 건물 변환을 반영한 분석점을 반환합니다.
             *
             * @param {import('three').Vector3} point 저장한 분석점
             * @returns {import('three').Vector3} 분석에 사용할 월드 좌표(EPSG:3857)
             */
            function getSunAnalysisPointWorld(point) {
                const source = sunAnalysisPointSources.get(point);
                if (!source) return point;
    
                source.mesh.updateWorldMatrix(true, false, true);
                return source.localPoint.clone().applyMatrix4(source.mesh.matrixWorld);
            }
    
            function creatLayer(param) {
                if (param === undefined || param === null)
                    return;
                let featureCollection = param.featureCollection;
                let layer = new Union3D.model.U3dModelShapeLayer({
                    name: param.name,
                    minlevel: 17,
                    drawline: true,
                    useproxy: true,
                    fieldFloor: 'NumOfFloors', // 층수 필드
                    // fieldheight: 'height', // 건물 높이 필드
                    floorHeight: 3.3, // 한 층 당 높이
                    setTopSideStyle: false, // 옆면, 윗면 각각 style 설정 유무
                    styleFunction: styleFunction,
                    textureurl: textureList,
                });
                app.addLayer(layer);
                window.layer = layer;
    
                clearPendingSunAnalysis();
                let count = 0;
                try {
                    app.loadingBar();
                    layer.ready.then(()=>{
                        //레이어 이벤트 추가
                        // 호출 순서 : mesh-loaded -> mesh-drawn -> layer-loaded
    
                        // shp 파일의 feature Collection을 바탕으로  mesh를 불러오는 작업이 완료 됬을때 호출되는 이벤트
                        // layer.addFeatureCollection() 함수가 호출된 이후, 각각의 feature 정보로 mesh를 생성하고 이를 layer modelList에 적재한 다음 호출
                        layer.on('mesh-loaded', function (e) {
                            console.log(e.data.getUid() +  " is loaded");
                        });
    
                        // layer의 작업이 완료 됬을 때 호출되는 이벤트
                        // 작업 대기 중인 모든 mesh가 씬에 적재되고 그려진 이후 호출된다.
                        // 다른 layer-loaded 이벤트와 식별하기 위해 event callback 함수 다음 파라미터로 이름을 준다.
                        //  layer.once()로 호출할 경우 이름은 생략 가능하지만
                        //  layer.on()으로 호출해 layer가 update되고 작업이 완료될때마다 호출하고 싶다면 이름을 꼭 넣어줘야한다!!!
                        layer.once('layer-loaded', function () {
                            console.log("layer-loaded");
                            app.endloadingBar();
    
                        }, "user");
    
                        // mesh가 레이어의 씬에 적재되어 그려진 질 때마다 호출되는 이벤트.
                        layer.on('mesh-drawn', function (e) {
                            const mesh = e.data;
                            console.log(mesh.getUid() +  " is drawn");
                        });
    
                        if (featureCollection.features.length > 0) {
                            app.showLayer(layer.getName(), true);
                            return layer.addFeatureCollection(featureCollection).then(()=>{
                                layerList.push(layer);
                                printShpModels();
                                app.fitLayerExtent(layer.getName(), false, -100);
                            });
                        }
                    }).catch(error => {
                        app.endloadingBar();
                        console.error('레이어 초기화 후 처리 중 오류가 발생했습니다.', error);
                    });
                } catch (e) {
                    confirm(e.message);
                }
            }
    
            function styleFunction() {
                return {
                    color: 0xcccccc, //+ 색상 입력 가능
                    opacity: 1, //+투명도 입력 가능
                    visible: true, //+ 가시화 여부
                    imgvisible: true,
                    multipleTexture: true,
                    multiSideFunction : multiSideFunction,
                };
            }
            //벽 이미지 지정 함수
            window.sumWidth = 0;
            function multiSideFunction(mesh, vertices ,width, floor, normal) {
                let geometry = mesh.geometry;
                let depth = geometry.parameters.options.depth;
                let step = geometry.parameters.options.steps;
                let maxHeight = mesh.position.z + depth/2;
                let floorHeight = depth / step;
    
                let userStyle = {};
                userStyle.materialIndex =[1];
    
                const epsilon = 0.01; // 오차 범위 설정
    
                //천장 또는 밑면일 경우
                if (floor === 'roof') {
                    userStyle.materialIndex =[0];
                    userStyle.imageSize = 1024;
                    if(mesh._uproperties.type === "Model_Rectangle") {
                        userStyle.repeat = 7;
    
                    }else {
                        userStyle.repeat = 10;
                    }
                }
                else {
                    if (!exampleDisposed && pendingDefaultAnalysisMesh === undefined) pendingDefaultAnalysisMesh = mesh;
    
                    if (width >8) {
                        userStyle.materialIndex =[3]; // 특정 너비 이상의 9옆면 텍스처 적용
                    }
                    else if (width <5) {
                        userStyle.materialIndex =[2];
                    }else {
                        userStyle.materialIndex =[1];
                        //아파트 로고 출력
                        let logPosition = maxHeight - floorHeight;
                        if (Math.abs(logPosition - vertices[2].z) < epsilon ) {
                            userStyle.materialIndex = [1,4];
                            userStyle.imageScale = 0.7;
                        }
                    }
                }
    
                return userStyle;
            }
    
            let isFloorSelectMode = false;
            const selectedFloors = new Map();
            $('.btn-select-floor').on('click.complexShpSelection', function () {
                if (!isFloorSelectMode) {
                    selectOff(); // 건물 선택 모드 해제
                    selectFloorOn();
                } else {
                    selectFloorOff();
                }
            });
    
            function selectFloorOn () {
                if (isFloorSelectMode) return;
                app.on('click', selectFloor);
                isFloorSelectMode = true;
                $('.btn-select-floor').addClass('active').attr('aria-pressed', 'true');
            }
    
            function selectFloorOff () {
                if (!isFloorSelectMode) return;
                isFloorSelectMode = false;
                app.off('click', selectFloor);
                clearFloorSelection();
                $('.btn-select-floor').removeClass('active').attr('aria-pressed', 'false');
            }
    
            function selectFloor(e) {
                const hit = app.intersectAtPixel(e)?.find(({object}) => object.name !== 'highLight');
                const mesh = hit?.object;
                if (!hit?.face || mesh.isLine || mesh._sleeping || mesh._disposed || typeof mesh.getVertexAsFace !== 'function') {
                    clearFloorSelection();
                    return;
                }

                const layerName = mesh.getLayerName?.();
                const floorLayer = layerList.find(candidate => candidate.getName() === layerName);
                if (!floorLayer) {
                    clearFloorSelection();
                    return;
                }

                const {a, b, c} = hit.face;
                const vertices = mesh.getVertexAsFace([a, b, c], true);
                const hitFloor = vertices?.length ? floorLayer.getFloor(mesh, vertices) : undefined;
                // 지붕을 누르면 레이어가 강조하는 최상층을 표시하고 분석합니다.
                const floor = hitFloor === 'roof' ? mesh.geometry.parameters.options.steps : hitFloor;
                if (!Number.isInteger(floor) || floor < 1) {
                    clearFloorSelection();
                    return;
                }

                floorLayer.setSelectFloor(mesh, floor, {color: '#E00000', opacity: 0.5});
                // 건물별 층 강조를 유지하면서 최근 선택을 패널과 분석에 사용합니다.
                selectedFloors.delete(mesh);
                selectedFloors.set(mesh, {mesh, layer: floorLayer, floor});
                updateFloorSelectionInfo();
                app.updateData();
            }

            function clearFloorSelection(targetLayer) {
                let changed = false;
                for (const [mesh, selection] of selectedFloors) {
                    if (targetLayer && selection.layer !== targetLayer) continue;
                    selection.layer.clearSelectFloor(mesh);
                    selectedFloors.delete(mesh);
                    changed = true;
                }
                if (!targetLayer || changed) updateFloorSelectionInfo();
                if (changed) app.updateData();
            }

            function updateFloorSelectionInfo() {
                const selection = Array.from(selectedFloors.values()).at(-1);
                if (!selection) {
                    clearSelectionInfo();
                    return;
                }
                renderSelectedBuildings([selection]);
                clearPendingSunAnalysis();
                const {mesh, layer, floor} = selection;
                mesh.updateWorldMatrix(true, false, true);
                layer.traverseFloor(mesh, floor, (floorMesh, vertices) => {
                    if (floorMesh && vertices?.length) addWallAnalysisPoints(floorMesh, vertices);
                });
            }

            /**
             * 외벽의 양쪽 세로 모서리 중점을 잇는 선을 나눠 각 구간 중앙에 분석점을 추가합니다.
             * 세로 모서리 두 개를 얻을 수 없는 면은 정점 평균에 분석점 하나를 추가합니다.
             *
             * @param {import('three').Mesh} mesh 월드 행렬을 갱신한 건물 메시
             * @param {Array<import('three').Vector3>} vertices 로컬 정점에 메시 위치를 더한 면 정점 배열
             */
            function addWallAnalysisPoints(mesh, vertices) {
                const firstVertex = vertices[0];
                const startEdge = [];
                const endEdge = [];
                for (const vertex of vertices) {
                    if (vertex.x === firstVertex.x && vertex.y === firstVertex.y) startEdge.push(vertex);
                    else endEdge.push(vertex);
                }

                if (startEdge.length !== 2 || endEdge.length !== 2 ||
                    endEdge[0].x !== endEdge[1].x || endEdge[0].y !== endEdge[1].y) {
                    const faceCenter = new GeOnDT.THREE.Vector3();
                    for (const vertex of vertices) faceCenter.add(vertex);
                    addSunAnalysisPoint(mesh, faceCenter.divideScalar(vertices.length));
                    return;
                }

                const start = startEdge[0].clone().lerp(startEdge[1], 0.5);
                const end = endEdge[0].clone().lerp(endEdge[1], 0.5);
                // 길이는 현재 메시 변환으로 측정하고, 저장할 좌표는 addSunAnalysisPoint의 입력 기준을 유지합니다.
                const worldStart = start.clone().sub(mesh.position).applyMatrix4(mesh.matrixWorld);
                const worldEnd = end.clone().sub(mesh.position).applyMatrix4(mesh.matrixWorld);
                const wallLengthMeters = GeOnDT.UMathEngine.getMeterDistanceByGooglePoints(worldStart, worldEnd);
                const segmentCount = Number.isFinite(wallLengthMeters)
                    ? Math.max(1, Math.ceil(wallLengthMeters / WALL_SAMPLE_SPACING_METERS))
                    : 1;

                for (let i = 0; i < segmentCount; i++) {
                    const midpointRatio = (i + 0.5) / segmentCount;
                    addSunAnalysisPoint(mesh, start.clone().lerp(end, midpointRatio));
                }
            }

            function addBuildingSunAnalysisPoints(layer, building, {includeHorizontalFaces}) {
                if (building._disposed || building._sleeping) return;
                building.updateWorldMatrix(true, false, true);
                layer.traverseAllFloor(building, (mesh, vertices, width, floor, normal) => {
                    if (!mesh || !vertices || vertices.length < 3) return;
                    if (floor !== 'roof') {
                        addWallAnalysisPoints(mesh, vertices);
                    } else if (includeHorizontalFaces && normal?.z <= 0) {
                        // 레이어가 지붕과 밑면에 같은 층 값을 부여하므로 위를 향하는 면을 로컬 법선으로 구분합니다.
                        const faceCenter = new GeOnDT.THREE.Vector3()
                            .add(vertices[0]).add(vertices[1]).add(vertices[2]).divideScalar(3);
                        addSunAnalysisPoint(mesh, faceCenter);
                    }
                });
            }
    
            function printShpModels() {
                let list = layerList;
                let str = '';
                list.forEach(function (object) {
                    str += '<div class="d-flex layer" name="' + object.getName() + '">';
                    str += '<div class="flex-1 layer-name-div">' + object.getName() + '</div>';
                    str += '<div class="text-right">';
                    str += '<div class="btn-group">';
                    str += '<div class="btn btn-xs btn-default btn-showLabel">라벨보기</div>';
                    str += '<div class="btn btn-xs btn-default btn-hideLabel">라벨숨김</div>';
                    str += '<div class="btn btn-xs btn-danger btn-cancel-remove">삭제</div>';
                    str += '</div>';
                    str += '</div>';
                    str += '</div>';
                });
    
    
                str = str === '' ? '<pre>설계건물(shp)이 없습니다</pre>' : str;
                $('.remove-target-list').html(str);
    
            }
    
            //일조량 분석 수행
            $(document).on('click.complexShpSunAmount', '#sunAmount', function () {
                if (exampleDisposed || sunAmountRunning) return;
                if (pendingDefaultAnalysisMesh && !points?.length) {
                    const layer = layerList.find(candidate => candidate._modelList?.includes(pendingDefaultAnalysisMesh));
                    if (layer) addBuildingSunAnalysisPoints(layer, pendingDefaultAnalysisMesh, {includeHorizontalFaces: false});
                }
                if (!points?.length) {
                    context.elements.root.dispatchEvent(new CustomEvent('sun-amount-progress', {
                        detail: {status: 'empty', completed: 0, total: 0, debugTiming: null}
                    }));
                    return;
                }
                const analysisPoints = points;
                clearPendingSunAnalysis();
                return activeSunAmount(analysisPoints);
            });
    
            $(document).on('click.complexShpSelection', '.layer-name-div', function () {
                let name = $(this).closest('.layer').attr('name');
                let layer = app.getLayerByName(name);
                if (layer !== undefined) {
                    const selector = selectOn();
                    selector.addSelected(layer._modelList).then(() => {
                        if (select === selector) printSelectedList({data: selector.getSelected()});
                    }).catch(error => console.error('설계 건물 선택에 실패했습니다.', error));
                }
            });
    
            //레이어 라벨 보이기
            $(document).on('click', '.btn-showLabel', function () {
                let name = $(this).closest('.layer').attr('name');
                let layer = app.getLayerByName(name);
                layer.showLabel(true);
            });
    
            //레이어 라벨 감추기
            $(document).on('click', '.btn-hideLabel', function () {
                let name = $(this).closest('.layer').attr('name');
                let layer = app.getLayerByName(name);
                layer.showLabel(false);
            });
    
            // 설계건물 삭제
            $(document).on('click.complexShpSelection', '.btn-cancel-remove', function () {
                let name = $(this).closest('.layer').attr('name');
    
                let layer = app.getLayerByName(name);
                if (layer) {
                    if (layer._modelList?.includes(pendingDefaultAnalysisMesh)) pendingDefaultAnalysisMesh = null;
                    if (isFloorSelectMode) clearFloorSelection(layer);
                    const selected = select?.getSelected().filter(mesh => mesh.getLayerName?.() === name);
                    if (selected?.length) {
                        selected.forEach(mesh => select.removeSelected(mesh));
                        printSelectedList({data: select.getSelected()});
                    }
                    app.removeLayer(layer);
                }
                let idx = layerList.findIndex(function (layer_) {
                    return layer_ === layer;
                });
                if (idx > -1) {
                    layerList.splice(idx, 1);
                    document.querySelector('#getfile').value = "";
                    printShpModels();
                }
            });
    
            // 전체 지우기
            $('.btn-cancel-all').on('click.complexShpSelection', function () {
                clearCurrentSelection();
                layerList.forEach(function (value) {
                    let name = value.getName();
                    app.removeLayer(name);
                });
                layerList = [];
                printShpModels();
            });
    
            // 저장하기
            $('.btn-save-building').on('click', function () {
                layerList.forEach(function (value) {
                    let saveData = value.getParam();
                    saveData.featureCollection = value.getFeatureCollection();
                    saveParameter.push(JSON.stringify(saveData));
                });
    
                confirm('설계건물 작업이 저장되었습니다.')
            });
    
            // 불러오기
            $('.btn-load-building').on('click', function () {
                $('.btn-cancel-all').click();
    
                if (shpList.length === 0) {
                    confirm('저장된 설계건물 목록이 없습니다');
                    return;
                }
    
                shpList.forEach(function (param) {
                    creatLayer(param)
                });
                printShpModels();
                confirm(shpList.length + "개의 설계건물(shp)을 불러왔습니다.");
            });
    
            //선택 모듈 기본 설정
            let select;
            $('.btn-select').on('click.complexShpSelection', function () {
                if (select === undefined) {
                    selectOn();
                } else {
                    selectOff();
                }
    
            });
            $(document).on('click', 'input[type=checkbox]', checked);
    
            function checked(e) {
                var $checkbox = $(e.target);
                if ($checkbox[0].checked) {
                    app.setFlyMode();
                    app.getDomElement().focus();
                } else {
                    app.setPanMode();
                }
            }
    
            //선택 모듈 활성화
            function selectOn() {
                selectFloorOff();
                if (select === undefined) {
                    select = new Union3D.select.U3dSelect({mode: $('select[name="mode"]').val()});
                    window.selector = select;
                    app.addSelect(select);
                    // selector 스타일은 addSelect() 이후에 적용합니다.
                    select.setSelectorColor({
                        stroke: {
                            color: 'rgba(255, 255, 0, 1.0)',
                            width: 3
                        },
                        fill: {
                            color: '#ff00ff'
                        }
                    });
                    select.setSelectedColor('rgba(255,100,0)', 0.4);
                    select.active();
                    select.on('change', printSelectedList);
                    select.on('end', clearEmptyBuildingSelection);
                }
                $('.btn-select').addClass('active').attr('aria-pressed', 'true');
                return select;
            }
    
            //선택 모듈 비활성화
            function selectOff() {
                if (select !== undefined) {
                    select.off('change', printSelectedList);
                    select.off('end', clearEmptyBuildingSelection);
                    select.deactive();
                    app.removeSelect(select);
                    select = undefined;
                }
                window.selector = undefined;
                clearSelectionInfo();
                $('.btn-select').removeClass('active').attr('aria-pressed', 'false');
            }
    
            //선택모드 설정
            $(document).on('change.complexShpSelection', 'select[name="mode"]', function () {
                selectOn().setMode(this.value);
                clearSelectionInfo();
            });

            cleanupSelection = () => {
                selectOff();
                selectFloorOff();
                $(document).off('.complexShpSelection');
                $('.btn-select, .btn-select-floor, .btn-cancel-all, #apply').off('.complexShpSelection');
                $(labelForm).off('.complexShpSelection');
            };
    
    
            $(document).on('click.complexShpSelection', '.btn-obj-export', function () {
                const selected = select?.getSelected();
                if (!selected?.length) {
                    alert('Please Select Object.');
                    return;
                }
                select.clearHighlights();
                exportOBJ(selected);
                clearBuildingSelection();
            });
    
            $(document).on('click.complexShpSelection', '.btn-umesh-export', function () {
                const selected = select?.getSelected();
                if (!selected?.length) {
                    alert('Please Select Object.');
                    return;
                }
                select.clearHighlights();
                exportUMesh(selected);
                clearBuildingSelection();
            });
    
            function exportOBJ(meshes) {
                const fileName = 'GeOnDT_file.obj';
                const parsingOpt = {
                    parseMaterial : true,
                    mtlFileName : 'GeOnDT_file'
                }
    
                const objWriter =  new Union3D.writer.UOBJWriter();
                objWriter.parse(meshes, parsingOpt).then((data)=> {
    
                    // .obj 파일 다운
                    const element = document.createElement('a');
                    const objectURL = URL.createObjectURL(data.obj);
    
                    document.body.appendChild(element);
                    element.download = fileName;
                    element.href = objectURL;
                    element.click();
    
                    element.remove();
    
                    // .mtl 파일 다운
                    const element2 = document.createElement('a');
                    const mtlURL = URL.createObjectURL(data.mtl.blob);
    
                    document.body.appendChild(element2);
                    element2.download = data.mtl.name;
                    element2.href = mtlURL;
                    element2.click();
    
                    element2.remove();
    
                    // 리소스 파일 다운
                    let resource = data.mtl.resource
                    resource.forEach((image)=>{
                        const element = document.createElement('a');
                        const imageURL = URL.createObjectURL(image.blob);
    
                        document.body.appendChild(element);
                        element.download = image.name;
                        element.href = imageURL;
                        element.click();
    
                        element.remove();
    
                    })
    
                    toast('obj file Export Success.');
                });
            }
    
            function exportUMesh(selected) {
                const UMeshWriter = new Union3D.writer.UMeshWriter({
                    app : app,
                });
    
                let meshes = [];
                selected.forEach((mesh, idx)=>{
                    let meshMap = {};
                    let items = [];
                    meshMap.type = "mesh"
                    meshMap.name = "UMesh_" + idx;
                    mesh.traverse((child)=>{
                        if(child.isMesh) {
                            items.push(child)
                        }
                    });
                    meshMap.items = items;
                    meshes.push(meshMap);
                });
    
                let imageFlipY = $("#imageFlipY").is(':checked');
                let writeInfo = {
                    imageFlipY : imageFlipY
                }
    
                UMeshWriter.write(meshes, writeInfo).then((data)=> {
    
                    // .umesh 파일 다운
                    const fileName = 'GeOnDT_file.umesh';
                    const element = document.createElement('a');
                    const umeshBlobUrl = URL.createObjectURL(data.umesh); // object url 생성
                    element.download = fileName;
                    element.href = umeshBlobUrl;
                    element.click();
    
                    document.body.appendChild(element);
                    element.remove();
                    toast('umesh file Export Success.')
    
                    // 리소스 다운
                    const resource = data.resource
                    resource.forEach((image)=>{
                        const fileName = image.name;
                        const element = document.createElement('a');
                        const resourceBlobUrl = URL.createObjectURL(image.blob); // object url 생성
                        element.download = fileName;
                        element.href = resourceBlobUrl;
                        element.click();
    
                        document.body.appendChild(element);
                        element.remove();
                    });
                });
            }
    
    
            $(document).on('click.complexShpSelection', '.btn-select-clear', clearCurrentSelection);

            function clearCurrentSelection() {
                if (isFloorSelectMode) clearFloorSelection();
                else clearBuildingSelection();
            }

            function clearBuildingSelection() {
                select?.clear();
                clearSelectionInfo();
            }

            function clearEmptyBuildingSelection() {
                if (select?.getSelected().length === 0) clearSelectionInfo();
            }

            function clearSelectionInfo() {
                clearPendingSunAnalysis();
                renderSelectedBuildings([]);
                updateBuildingEditPanel([]);
                endBuildingEdit();
            }

            function updateBuildingEditPanel(buildings) {
                if (buildings.length !== editableBuildings.length || buildings.some((mesh, index) => mesh !== editableBuildings[index])) {
                    labelForm.reset();
                }
                editableBuildings = buildings;
                editPanel.hidden = buildings.length === 0;
            }

            function renderSelectedBuildings(buildings) {
                const $list = $(context.elements.root).find('.select-target-list').empty();
                if (buildings.length === 0) {
                    $list.append($('<pre>', {text: '선택된 건물이 없습니다'}));
                    return;
                }

                for (const {mesh, floor} of buildings) {
                    const layerName = mesh.getLayerName();
                    const uid = mesh.getUid();
                    const properties = mesh._uproperties ?? {};
                    const fields = [
                        ['레이어 이름', layerName], ['ID', uid], ['모델타입', properties.type], ['층수', properties.NumOfFloors]
                    ];
                    if (floor !== undefined) fields.push(['선택 층', floor + '층']);

                    const $row = $('<div>', {class: 'd-flex select-item', layer: layerName, uid});
                    const $details = $('<div>', {class: 'flex-1'}).appendTo($row);
                    for (const [label, value] of fields) {
                        const text = document.createTextNode(String(value ?? '–') + ' ');
                        $details.append($('<span>', {class: 'badge', text: label}), text);
                    }
                    $row.append($('<span>', {class: 'badge', text: 'INFO'}), document.createTextNode(String(properties.HINT ?? '–')));
                    $list.append($row);
                }
            }

            function printSelectedList(e) {
                const selected = (e.data ?? []).filter(mesh => mesh?._uproperties && !mesh.isLine);
                if (selected.length === 0) {
                    clearSelectionInfo();
                    return;
                }
                if (!selected.includes(gizmoObject)) endBuildingEdit();
                renderSelectedBuildings(selected.map(mesh => ({mesh})));
                updateBuildingEditPanel(selected);

                clearPendingSunAnalysis();
                const firstBuilding = selected[0];
                const layerName = firstBuilding.getLayerName();
                const buildingLayer = layerList.find(candidate => candidate.getName() === layerName);
                firstBuilding.traverse((child) => {
                    if (buildingLayer && child.getLayerName?.() === layerName) {
                        addBuildingSunAnalysisPoints(buildingLayer, child, {includeHorizontalFaces: true});
                    }

                    if (child.traverseFace) {
                        child.traverseFace(function (face) {
                            if (face !== undefined) {
                                let materialIndex = child.getMaterialIndexAsFace(face); // face에 출력 되는 textrue를 검색하는 API
                                if (materialIndex === 3) {
                                    //materialIndex가 3이면 창문
                                }
                            }
                        });
                    }
                });
            }

            $(labelForm).on('submit.complexShpSelection', async function (event) {
                event.preventDefault();
                if (labelButton.disabled || editableBuildings.length === 0) return;

                const labelText = labelInput.value;
                const labelScene = app.getSceneComment();
                if (!labelScene) {
                    alert('건물 라벨을 표시할 수 없습니다.');
                    return;
                }

                labelButton.disabled = true;
                const results = await Promise.allSettled(editableBuildings.map(async mesh => {
                    const layerName = mesh.getLayerName();
                    const owner = layerList.find(candidate => candidate.getName() === layerName);
                    if (!owner || mesh._disposed || mesh._sleeping) return;

                    const existingLabel = mesh.getLabel();
                    if (!existingLabel) {
                        if (labelText === '') return;
                        await owner.createLabel(mesh, {label: labelText});
                    }

                    if (exampleDisposed || mesh._disposed || mesh._sleeping || !layerList.includes(owner)) return;
                    const label = mesh.getLabel();
                    if (!label) return;
                    if (existingLabel) mesh.setLabelText(labelText);
                    if (label.parent !== labelScene) labelScene.add(label);
                    label.show();
                }));

                if (exampleDisposed) return;
                labelButton.disabled = false;
                app.updateData();
                const failures = results.filter(result => result.status === 'rejected');
                if (failures.length) {
                    console.error('건물 라벨 적용에 실패했습니다.', failures.map(failure => failure.reason));
                    alert('선택한 건물 중 일부의 라벨을 적용하지 못했습니다.');
                }
            });
    
    
            //스타일 적용 버튼
            $('#apply').on('click.complexShpSelection', function () {
                if (select === undefined || select.getSelected().length === 0) {
                    alert('Please Select Object.');
                    return;
                }
                let targets =  select.getSelected();
                clearBuildingSelection();
                targets.forEach(function (obj) {
                    obj.setColor($('#stroke').val());
                    obj.setOpacity($('#transparent').val());
                });
            });
    
            //스타일 전체 적용 버튼
            $('#layer-apply').on('click', function () {
                if (select === undefined || select.getSelected().length === 0) {
                    alert('Please Select Object.')
                    return;
                }
                let layerNames = [];
                select.getSelected().forEach(function (obj) {
                    //select.clear();
                    let layerName = obj.getLayerName();
                    if (!layerNames.includes(layerName)) {
                        let idx = layerList.findIndex(function (layer) {
                            return layer.getName() === layerName;
                        });
                        if (idx > -1) {
                            let layer = layerList[idx];
    
                                layer.setStyle({
                                    color: $('#stroke').val(),
                                    opacity: $('#transparent').val()
                                });
                            layerNames.push(layerName);
                        }
                    }
                });
            });
    
            function endBuildingEdit() {
                if (!isGizmo) return;
                isGizmo = false;
                analyGizmoModel.deactive();
                gizmoObject = undefined;
            }

            $(document).on('click.complexShpSelection', '.btn-gizmo', function (e) {
                if (e.target.id === 'end') {
                    endBuildingEdit();
                    return;
                }
                if (select === undefined || select.getSelected().length === 0) {
                    alert('Please Select Object.')
                    return;
                }
    
                if(isGizmo === false) {
                    analyGizmoModel.active();
                    isGizmo = true;
                }
                analyGizmoModel.setMode(e.target.id);
                gizmoObject = select.getSelected()[0];
                analyGizmoModel.setObject(gizmoObject);
            });
    
    
            let now = new Date();
            /**
             * 선택한 분석점을 처리하고 진행률과 종료 상태를 알립니다.
             *
             * @param {Array<import('three').Vector3>} points 분석할 지점의 저장 좌표
             * @returns {Promise<void>} 모든 분석점의 처리와 알림이 끝나면 완료되는 Promise
             */
            async function activeSunAmount(points) {
                sunAmountRunning = true;
                let completed = 0;
                let totalMs = 0;
                let lastMs = 0;

                function reportProgress(status) {
                    if (exampleDisposed) return;
                    context.elements.root.dispatchEvent(new CustomEvent('sun-amount-progress', {
                        detail: {
                            status,
                            completed,
                            total: points.length,
                            debugTiming: DEBUG_SUN_AMOUNT_TIMING ? {totalMs, lastMs} : null
                        }
                    }));
                }

                try {
                    reportProgress('running');
                    await yieldSunAmountWork();
                    if (exampleDisposed) return;
                    app.endAnalySunAmount();
                    app.setSunShineMode(true);
                    app.setTimeSun(now);
                    const time = app.getTimeSun();
                    const startTime = app.getTimeSunrise(time);
                    const endTime = app.getTimeSunset(time);
                    let lastUiYield = performance.now();

                    for (let i = 0; i < points.length; i++) {
                        const worldPoint = getSunAnalysisPointWorld(points[i]);
                        const geoPoint = app.vector3ToGeoGraphic(worldPoint);
                        // 대기·좌표 변환·콘솔 출력이 분석 시간에 섞이지 않도록 호출 구간만 측정합니다.
                        const analysisStarted = DEBUG_SUN_AMOUNT_TIMING ? performance.now() : 0;
                        const result = analy.analySunAmount(startTime, endTime, geoPoint, 1, {
                            isDraw: true
                        });
                        if (DEBUG_SUN_AMOUNT_TIMING) {
                            lastMs = performance.now() - analysisStarted;
                            totalMs += lastMs;
                        }
                        completed++;
                        printAmount((i + 1) + '번', result);

                        // 모든 지점의 콜백을 한 번에 예약하면 화면 갱신 전에 분석이 몰릴 수 있습니다.
                        if (completed < points.length && performance.now() - lastUiYield >= 32) {
                            reportProgress('running');
                            await yieldSunAmountWork();
                            if (exampleDisposed) return;
                            lastUiYield = performance.now();
                        }
                    }
                    reportProgress('complete');
                } catch (error) {
                    if (!exampleDisposed) {
                        reportProgress('error');
                        console.error('일조량 분석 실패', error);
                    }
                } finally {
                    sunAmountRunning = false;
                }
            }
    
            function printAmount(name, result) {
                let str = `분석지점 :  ${name} \n`;
                let totalAmount = 0;
    
                for (let i = 0; i < result.length; i++) {
                    let data = result[i];
                    let start = data.start.format('yyyy-MM-dd a/p hh:mm:ss')
                    let end = data.end.format('yyyy-MM-dd a/p hh:mm:ss')
                    str += `일조시작 시간:  ${start}  \n`;
                    str += `그림자가 드는 시간: ${end} \n`;
                    str += `일조량: ${data.amount} 분 \n`;
                    totalAmount += data.amount;
                }
                str += `총일조량: ${totalAmount} 분 \n`;
                console.log(str)
            }
    
            window.app = app;
        };

    await __runLegacyReadyCallback();
    return {
        app: context.app,
        /**
         * 예약한 분석 작업과 예제의 분석 버튼 이벤트를 해제합니다.
         */
        dispose() {
            exampleDisposed = true;
            clearTimeout(sunAmountYieldTimer);
            sunAmountYieldTimer = null;
            if (resumeSunAmount) resumeSunAmount();
            resumeSunAmount = null;
            if (cleanupSelection) cleanupSelection();
            $(document).off('.complexShpSunAmount');
        }
    };
}

/**
 * 자동 이관 예제의 Lifecycle 정리 함수를 호출합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 */
export async function dispose(context, example) {
    if (example && typeof example.dispose === 'function') example.dispose();
}
