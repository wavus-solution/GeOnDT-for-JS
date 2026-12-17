/**
 * 자동 이관된 기존 예제 기능을 Common Runtime에서 실행합니다.
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {Promise<Record<string, unknown>>} 예제 상태
 */
export async function initialize(context) {
    const {resolveDataProxyOptions} = globalThis.GeOnDT_Proxy;
    const homePositon = {lat: 127.002, lon:37.473, height: 1000, left: 152.2, down:80}
    
        $(document).on('mouseover', '.info-box', function (e) {
            $('.ex-explanation').show();
        });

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

    let WMSImageLayer = function (Union3D, app, opt) {
            this._type = "WMSImageLayer";
            this.layer = undefined;
            this._union3d = Union3D;
            this._app = app;
            this._name = opt.name;
            this.options = opt;
            this.ready = $.Deferred();
        }
        WMSImageLayer.prototype.create = function () {
            let self = this;
            self.layer = new self._union3d.image.U3dImageWMSLayer(this.options);
            self._app.addLayer(this.layer);
            this.layer.ready.then(() => {
                self.ready.resolve();
            }).catch(function () {
                self.ready.reject();
            });
        }
        WMSImageLayer.prototype.show = function (isShow) {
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
                baseurl: "https://mt0.google.com/vt/lyrs=m&hl=en&x={x}&y={-y}&z={z}", //+ 이미지 데이터 URL, *필수 입력
                reverseY: true, //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
                transparent: true,  //+ layer 투명화 여부
            },
            emapsat: {
                name: 'emapsat',  //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                url: globalThis.layerInfo.image.emapsaturl, // JSP 프록시가 위성 지도 원본에 요청합니다.
                reverseY: true, //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
                useProxy: true, //+ 프록시 사용 여부, defaultValue(opt.useproxy, faLse)
                xyorder: "xy" //+ Col Row 순서, defaultValue(opt.xyorder, 'xy');
            },
            emapbase: {
                name: 'emapbase', //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                url: globalThis.layerInfo.image.emapbaseurl, // JSP 프록시가 기본 지도 원본에 요청합니다.
                reverseY: true, //+ Y축 반전 여부, defaultValue(opt.reverseY, false)
                useProxy: true, //+ 프록시 사용 여부, defaultValue(opt.useproxy, faLse)
                xyorder: "xy", //+ Col Row 순서, defaultValue(opt.xyorder, 'xy');
            },
            korea_terrain: {
                name: 'korea_terrain', //+ 레이어 이름, defaultValue(opt.name, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}, *필수 입력
                baseurl: `${GeOnDT_Proxy_Prefix}/dt-data/dem/DEM_4/Korean_peninsula/`, //+ 고도 데이터 기본 URL, *필수 입력
                ext: '.umf', //+ 파일 확장자, *필수 입력
                reverseY: true, //+ X축 반전 여부, defaultValue(opt.reverseY, false)
                minlevel: 9,  //+ 가시화 최소 레벨
                maxlevel: 17, //+ 가시화 최대 레벨
                useproxy: false, //+ 프록시 사용 여부, defaultValue(opt.useproxy, faLse)
            },
            mountainRoad: {
                name: 'mountainRoad',  //+ 레이어 이름, defaultValue(opt.naem, Guid()) : 임의의 문자열을 생성하는 함수. @return {string}
                baseurl: '/geoserver/digitaltwin/ows',  //+ 이미지 데이터 URL, *필수 입력
                layername: 'digitaltwin:mountainRoad', //+ layer 이름
                ext: 'image/png', //+ 파일 확장자
                reverseY: false, //+ osm은 reverseY: false
                minlevel: 10, //+ 가시화 최소레벨, defaultValue(opt.minlevel, 17)
                styles: "mountainRoad_gray",  //스타일 문자열, 미입력시 적용x
                useproxy: false,
                transparent: true,
                opacity: 0.7
            },
        };
    
        let LayerList = function (Union3D, app) {
            return {
                //이미지레이어
                satellite: new ImageLayer(Union3D, app, LAYER_OPT.satellite),
                base: new ImageLayer(Union3D, app, LAYER_OPT.base),
                hybrid: new ImageLayer(Union3D, app, LAYER_OPT.hybrid),
                osm: new ImageLayer(Union3D, app, LAYER_OPT.osm),
                google: new ImageLayer(Union3D, app, LAYER_OPT.google),
                emapsat: new ImageLayer(Union3D, app, LAYER_OPT.emapsat),
                emapbase: new ImageLayer(Union3D, app, LAYER_OPT.emapbase),
                mountainRoad: new WMSImageLayer(Union3D, app, LAYER_OPT.mountainRoad),
    
                //고도레이어
                korea_terrain: new HeightLayer(Union3D, app, LAYER_OPT.korea_terrain)
            }
        }

    //라이센스 인증
        const __runLegacyReadyCallback = function () {
            //지도 초기화
            const app = context.app;
            window.app = app;
    
            app.on('change', updatePosData);
            app.setHomePosition(homePositon.lat, homePositon.lon, homePositon.height, homePositon.left, homePositon.down); //경도, 위도, 높이, 방위각, 고도각
            app.updateHomePosition();
    
            app.createloadingBar('load');
            app.loadingBar();
    
            window.layers = new LayerList(GeOnDT, app);
            window.initLayerList = ['satellite','korea_terrain'];
            initLayer(initLayerList);
            initModelLayers();
            window.analy = app.getAnalysis('PhysicalFlow');
            window.analy.setOption({
                resolution:2, //물리 분석시, 지면 영역을 물리 분석영역으로 만들때의 해상도
                gravity:-12, //물리 분석 시, 중력값
                maxParticleNum:6000, //입자의 생성 한계값
                limitMinHeight:-10, //입자의 z값이 해당 값 밑으로 내려가면 사라짐
                limitTime:40000 //입자의 생존 시간 -> 생성 후 이시간이 지나면 사라짐
            });
        };

    $(document).on('click', '.input-showLayer:input[type=checkbox]', function (e) {
            const $checkbox = $(e.target);
            const name = $checkbox.attr('target');
            checkLayer(name, $checkbox[0].checked);
        });
    
        let areaRequest = 0;
        let slopeRequest = 0;
        let slopeClickKey;
        let slopeAnalysis;

        async function endAnalysis() {
            // 종료·초기화 전의 영역 생성 결과가 다음 분석의 버튼 상태를 바꾸지 않도록 합니다.
            areaRequest++;
            setSlope(false);
            $('#btn-active').text('분석 시작');
            $('#btn-flow, #btn-rain').hide();
            $('#btn-rain').text('물 흐름 시뮬레이션');
            $('#btn-slope').prop('disabled', false);
            window.flowSimulation = undefined;
            window.rainSimulation = undefined;
            // 비활성화는 기존 영역을 보존하므로 예제 종료 시 영역과 입자까지 지웁니다.
            if (window.analy.isActive()) await window.analy.deactive();
            await window.analy.clear();
        }

        $(document).on('click', '#btn-active', async function () {
            if (window.analy.isActive()) {
                await endAnalysis();
                return;
            }

            const request = ++areaRequest;
            try {
                // 영역을 그리는 동안에는 지도 클릭을 경사도 지점 선택과 공유하지 않습니다.
                setSlope(false);
                $('#btn-slope').prop('disabled', true);
                $('#btn-flow, #btn-rain').hide();

                await window.analy.active();
                if (request !== areaRequest) return;
                $(this).text('분석 종료');
                await window.analy.drawPhysicalArea();
                if (request !== areaRequest) return;

                $('#btn-flow, #btn-rain').show();
                $('#btn-slope').prop('disabled', false);
                setSlope(true);
            } catch (error) {
                if (request !== areaRequest) return;
                await endAnalysis();
                if (error !== false && error?.name !== 'AbortError') console.error(error);
            }
        });

        $(document).on('click', '#btn-clear', async function () {
            if ($('#btn-height').attr('aria-checked') === 'true') setHeight(false);
            await endAnalysis();
        });

        $(document).on('click', '#btn-flow', function (e) {
            window.analy.drawTargetArea().then(()=>{
                if(window.flowSimulation){
                    //window.analy.stopSimulation( window.flowSimulation);
                    //window.analy.removeSimulation( window.flowSimulation);
                }
                window.flowSimulation = window.analy.simulateFlow({
                    amount: 8, //흐르기 시작할때 생성량
                    initTime: 5000, //흐르기 생성 시간
                    radius: 1, //입자 크기
                    mass : 20, //입자 질량
                    resolution : 0.4,//흐르기 생성할 포인트의 해상도
                    steps :[
                        {max: 6, color: 0x232F94, opacity: 0.4},
                        {max: 15, color: 0x1D941F, opacity: 0.4},
                        {max: 25, color: 0xDFEB22, opacity: 0.4},
                        {color: 0xBD441B, opacity: 0.4}
                    ], //범례 -> max는 속도를 의미 max 보다 작을시 해당 색과 투명도를 사용
                    generateRatio :  1.0, // 흐르면서 생성 시킬지 여부의 확률, 값이 높을시 생성할 확률이 높아진다.
                    generateAmount : 5 // 흐르면서 생성 시키는 입자의 양
                });
            }).catch(error => {
                // 다른 분석으로 대체된 요청의 취소는 별도 오류로 표시하지 않습니다.
                if (error !== false && error?.name !== 'AbortError') console.error(error);
            });
        });
    
        $(document).on('click', '#btn-rain', function (e) {
            if(!window.rainSimulation) {
                window.rainSimulation = window.analy.simulateRain({
                    amount : 4,
                    initHeight : 600, //생성되는 입자 높이
                    radius :1, //입자 크기
                    mass : 8, //입자 질량
                    color : 0x85D3F2,
                    opacity: 0.3,
                });
                $(this).text('물 흐름 시뮬레이션 종료');
            }else{
                window.analy.stopSimulation( window.rainSimulation);
                window.analy.removeSimulation( window.rainSimulation);
                window.rainSimulation = undefined;
                $(this).text('물 흐름 시뮬레이션');
            }
        });
    
        function stopSlopeSelection() {
            if (slopeClickKey !== undefined) {
                context.app.unkey('click', slopeClickKey);
                slopeClickKey = undefined;
            }
            $('#physical-flow-slope-hint').prop('hidden', true);
        }

        // 영역이 준비되면 영역 전체를, 영역이 없으면 선택한 지점 주변을 표시합니다.
        function setSlope(enabled) {
            const request = ++slopeRequest;
            stopSlopeSelection();
            if (slopeAnalysis) {
                slopeAnalysis.clear();
                slopeAnalysis = undefined;
            }
            $('#btn-slope').attr('aria-checked', String(enabled));
            if (!enabled) return;

            const info = window.analy.getInfo();
            const hasArea = Boolean(info.box);
            const slope = context.app.getAnalysis('SlopeAspect');
            slopeAnalysis = slope;
            slope.mode = 'slope';
            slope.setOpacity(hasArea ? 0.15 : 1);
            slope.setAnalysisOption(hasArea ? {
                width: info.width,
                height: info.height,
                nx: Math.max(1, Math.floor(info.width / 5)),
                ny: Math.max(1, Math.floor(info.height / 5))
            } : {width: 600, height: 600, nx: 100, ny: 100});

            function showSlope(position) {
                slope.getSlope(position).catch(error => {
                    // 이전 요청의 취소가 새 스위치 상태를 덮어쓰지 않게 합니다.
                    if (request !== slopeRequest) return;
                    setSlope(false);
                    if (error !== false && error?.name !== 'AbortError') console.error(error);
                });
            }

            if (hasArea) {
                showSlope(info.center);
                return;
            }

            $('#physical-flow-slope-hint').prop('hidden', false);
            slopeClickKey = context.app.on('click', event => {
                if (request !== slopeRequest) return;
                const position = context.app.closestPointAtPixel(event);
                if (!position) return;
                stopSlopeSelection();
                showSlope(position);
            });
        }

        $(document).on('click', '#btn-slope', function () {
            setSlope(this.getAttribute('aria-checked') !== 'true');
        });

        function setHeight(enabled) {
            const height = context.app.getAnalysis('Height');
            height.setHeightVisible(enabled);
            $('#btn-height').attr('aria-checked', String(height.isHeightVisible()));
        }

        $(document).on('click', '#btn-height', function () {
            setHeight(this.getAttribute('aria-checked') !== 'true');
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
    
        function initLayer(list) {
            const basename = list[0];
            GeOnDT.UDEF.createPromise((resolve) => {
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
            }).then((resolve) => {
                if (resolve)
                    app.endloadingBar();
            });
        }
    
        function initModelLayers() {
            try {
                modelayers = app.createGroupLayer({
                    maxlevel: 19,
                    minlevel: 17,
                    name: 'u3f'
                });
                /* request U3f layers list */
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
                                makeU3FPackage: 1,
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
                    }
                })
            } catch (localBuldError) {
                console.log('Initialize Error Message : ' + localBuldError);
            }
        }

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
