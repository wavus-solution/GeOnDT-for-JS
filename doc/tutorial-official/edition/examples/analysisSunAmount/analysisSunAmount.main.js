/**
 * 자동 이관된 기존 예제 기능을 Common Runtime에서 실행합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {Promise<Record<string, unknown>>} 예제 상태
 */
export async function initialize(context) {
    const {resolveDataProxyOptions} = globalThis.GeOnDT_Proxy;
    const homePositon = {lat: 126.9395, lon: 37.52, height: 450, left: 2, down: 60}
    
        $(document).on('mouseover', '.info-box', function (e) {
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

    //라이센스 인증
        const __runLegacyReadyCallback = function () {
    
            //지도 기본 세팅///////////////////////////////////////
            window.app = context.app;
            app.setHomePosition(129.155, 35.1596, 435, 0, 45); //경도, 위도, 높이, 방위각, 고도각
            app.updateHomePosition();
            app.createloadingBar('load');
            app.on('change', updatePosData);
            //app.setBoundingTree(true); // 건물 영역 정교화
            //이미지 레이어 생성
            let layer = new GeOnDT.image.U3dImageXYZLayer({
                name: 'satellite',
                baseurl: "https://xdworld.vworld.kr/2d/Satellite/service/{z}/{x}/{-y}.jpeg",
                reverseY: true
            });
            app.addLayer(layer);
            //APP에 배경이미지 레이어를 필수로 설정해 주어야한다.
            app.setNameBaseLayer('satellite');
            app.showLayer('satellite', true);
    
            let terrainLayer = new GeOnDT.terrain.U3dHeightXYZLayer({
                name: 'Korea Terrain',
                baseurl: `${GeOnDT_Proxy_Prefix}/dt-data/dem/DEM_4/Korean_peninsula/`,
                ext: '.umf',
                reverseY: true,
                minlevel: 9,
                maxlevel: 17,
                useproxy: false
             });
            app.addLayer(terrainLayer);
            app.showLayer('Korea Terrain', true);
    
    
            //+ WFS 모델 ///////////////////////////////////////////////////////////////////
            // let wfsModel;
            // wfsModel = new GeOnDT.model.U3dModelWFSLayer({
            //     name: 'WFS Model', //+ WFS 3D 모델 레이어 이름, defaultValue(opt.name, Guid())  : 임의의 문자열을 생성하는 함수. @return {string}, *필수 입력
            //     layername: layerInfo.wfs_korea.layername, //+ 레이어 이름, *필수 입력
            //     // sldurl:  layerInfo.wfs_unionit.sldurl,
            //     baseurl: layerInfo.wfs_korea.baseurl, //+ baseurl 지도 서비스 기본 URL, *필수 입력
            //     //층수필드나 높이필드를 선택하여 사용
            //     //fieldheight: layerInfo.wfs_korea.fieldheight, //+ 높이 필드 (속성테이블 칼럼명), defaultValue(opt.fieldheight, undefined)
            //     fieldfloor: layerInfo.wfs_korea.fieldfloor, //+ 층수 필드 (속성테이블 칼럼명), defaultValue(opt.fieldheight, undefined)
            //     fieldheightfloor: layerInfo.wfs_korea.fieldheightfloor,
            //     floorheight: layerInfo.wfs_korea.floorheight, //+ 층수 높이 필드
            //     fieldKind: layerInfo.wfs_korea.fieldKind,  //+ 종류 필드 (속성테이블 칼럼명), defaultValue(opt.fieldKind, undefined)
            //     transperent: false, //+ 투명화 여부
            //     minlevel: 17, //+ 가시화 최소레벨,defaultValue(opt.minlevel, 17)
            //     drawline: true, //+ WFS 모델에 테투리 추가 여부
            //     opacity: 1, //+ 투명화 여부 true 일 경우, 투명도 설정값으로 적용
            //     textureurl: './image/buld/buld_texture_1.jpg',  //+ 텍스처 url, defaultValue(opt.textureurl, undefined)
            //     useproxy: true
            // });
            //
            // app.addLayer(wfsModel);
            // app.showLayer('WFS Model', true);
    
            // U3F
            initU3fModelLayers('u3fLayer');
    
            // sun Amount Analysis
            const analysis = app.getAnalysis("SunAmount");
            analysis.active();
            // var poi = undefined;
            let poiList = [];
            // 기존 분석 결과를 보존하고 아직 분석하지 않은 지점만 다음 실행에 포함합니다.
            const pendingPois = new Set();
            let isAnalyzing = false;
            let analyzeQueued = false;
            let labelsVisible = $('#analysisSunAmount-show-labels').prop('checked');
            updateSelection();
            $('#analysisSunAmount-show-labels').on('change', function () {
                labelsVisible = this.checked;
                poiList.forEach(function (poi) {
                    if (poi.labelPoi) poi.labelPoi.visible = labelsVisible;
                });
                app.setUpdateDate();
            });
            let now = new Date();
            let sunset = app.getTimeSunset(now);
            let sunraise = app.getTimeSunrise(now);
            let handle = $("#custom-handle");
            /////////////////////////////////////////////////////
    
            app.setSunShineMode(true); //일조권 모드 Set
            app.setTimeSun(now);// 현재시간으로 세팅
            getCurrentTime();
            app.endloadingBar();
            //초기값 세팅/////////////////////////////////////////
            $('input[type=date]').val(now.format('yyyy-MM-dd'));
            // $('input[type=time]').val(now.format('HH:mm'));
    
            const minStartTime = new Date(now);
            const minEndTime = new Date(now);
            minEndTime.setHours(minEndTime.getHours() + 5);
    
            $('#min-start').val(minStartTime.format('HH:mm'));
            $('#min-end').val(minEndTime.format('HH:mm'));
    
    
            const analy =  app.getAnalysis("SunAmount");
            $('#sunraise samp').html(sunraise.format('HH:mm:ss'));
            $('#sunset samp').html(sunset.format('HH:mm:ss'));
    
            /////////////////////////////////////////////////////
            //현재시간으로
            $('#now').on('click', function () {
                app.setTimeSun(new Date());
                let cur = getCurrentTime();
                $('#free-analy').val(cur.format('yyyy-MM-dd'));
                $('#sunraise samp').text(app.getTimeSunrise(cur).format('HH:mm:ss'));
                $('#sunset samp').text(app.getTimeSunset(cur).format('HH:mm:ss'));
                $('#time-slider').slider('value', cur.getHours() * 60 + cur.getMinutes());
                handle.text(cur.format('HH:mm'));
            });
            //자유분석 날짜Input
            $('#free-analy').on('change', function (e) {
                if (!this.value) return;
                app.setTimeSun(getDateFromString(this.value, handle.text()));
                getCurrentTime();
                let time = app.getTimeSun();
                let sunset = app.getTimeSunset(time);
                let sunraise = app.getTimeSunrise(time);
                $('#sunraise samp').html(sunraise.format('HH:mm:ss'));
                $('#sunset samp').html(sunset.format('HH:mm:ss'));
            });
            //자유분석 슬라이드바
            $('#time-slider').slider({
                value: now.getHours() * 60 + now.getMinutes(),
                min: 0, // min value
                max: 1440,
                create: function () {
                    let val = $(this).slider("value");
                    let time = minuteToString(val);
                    handle.text(time);
                },
                slide: function (event, ui) {
                    let val = ui.value;
                    let time = minuteToString(val);
                    handle.text(time);
    
                    let date = $('#free-analy').val();
                    if (!date) return;
                    app.setTimeSun(new Date(date + ' ' + time));
    
                    if (poiList.length !== 0) {
                        //각 시간별 그림자 유무 체크
                        poiList.forEach(function (poi) {
                            const position = app.vector3ToGeoGraphic(poi.getParameter().position);
                            let isShadow = app.isShadowAtTime(new Date(date + ' ' + time), position);
                            console.log('대상 : ' + poi.label + ' ( 시간 :' + date + ' ' + time + " / 일조유무: " + !isShadow + " )");
                        })
                    }
                    getCurrentTime();
                }
            });
            //일출,일몰시간
            $('#sunraise,#sunset').on('click', function (e) {
                let date = $('#free-analy').val();
                if (!date) return;
                let time = $(this).find('samp').text();
                app.setTimeSun(new Date(date + ' ' + time));
                let cur = getCurrentTime();
                $('#time-slider').slider('value', cur.getHours() * 60 + cur.getMinutes());
                handle.text(cur.format('HH:mm'));
            });
            //일조량 분석
    
            // analy.setUserStyle({
            //     0 :  {min: 0, max: 200, color: "#ff0000"},
            //     200 : {min: 200, max: 400, color: "#ff8000"},
            //     400 : {min: 400, max: 600, color: "#ffbf00"},
            //     600 : {min: 600, max: Infinity, color: "#fff700"},
            // });
    
            $('#analy-amount').on('click', analyzePendingPoints);

            function analyzePendingPoints() {
                if (isAnalyzing) {
                    analyzeQueued = true;
                    return;
                }
                const targets = Array.from(pendingPois);
                if (targets.length === 0) return;

                let startDateStr = $('#analysisSunAmount-date').val();
                let startTimeStr = $('#min-start').val();
                let start = getDateFromString(startDateStr, startTimeStr);
    
                let endTimeStr = $('#min-end').val();
                let end = getDateFromString(startDateStr, endTimeStr);
    
                isAnalyzing = true;
                analyzeQueued = false;
                updateSelection();
                app.loadingBar();
                const promises = targets.map(function (poi) {
                    return GeOnDT.UDEF.createPromise(function (resolve) {
                        // 실행을 양보한 사이 전체 삭제된 지점을 다시 표출하지 않습니다.
                        if (!pendingPois.has(poi)) {
                            resolve();
                            return;
                        }
                        // 원본 월드 Z를 실제 높이로 환산하여 높이 배율이 중복 적용되지 않도록 합니다.
                        const position = app.vector3ToGeoGraphic(poi.getParameter().position);
                        const result = app.analySunAmount(start, end, position, 1, {
                            name :  poi.label,
                            isDraw : true, // 분석 mesh 큐브를 그릴지 여부
                            type: "color", // color, cube
                            boxNum : 100,
                            styleFun : styleFun
                        }, 100000);
                        printAmount(poi, result, start, end);
                        pendingPois.delete(poi);
                        resolve();
                    });
                });
                Promise.allSettled(promises).then(function (results) {
                    const failures = results.filter(result => result.status === 'rejected');
                    if (failures.length > 0) {
                        failures.forEach(failure => console.error('일조량 분석 실패', failure.reason));
                        alert('일부 지점의 분석에 실패했습니다. 분석 대기 지점을 다시 분석해주세요.');
                    }
                }).finally(function () {
                    isAnalyzing = false;
                    app.endloadingBar();
                    updateSelection();
                    if (analyzeQueued) {
                        analyzeQueued = false;
                        analyzePendingPoints();
                    }
                });
            }
    
            function styleFun ( cubeMesh, sunAmount, type) {
                if(type === "cube") {
                    if(sunAmount > 600) {
                        return '#ff0000';
                    } else if (sunAmount <= 600 && sunAmount > 400) {
                        return '#ff8000';
                    } else if (sunAmount <= 400 && sunAmount > 200) {
                        return '#ffbf00';
                    } else {
                        return '#fff700';
                    }
                }
            }
    
            let clickKey;
            $('input[name="mode"]').on('change', function () {
                let mode = this.value;
                if (mode === 'map') {
                    draw.deactive();
                    app.unkey('click', clickKey);
                } else if (mode === 'target') {
                    draw.deactive();
                    app.unkey('click', clickKey);
                    clickKey = app.on('click', addTarget);
                } else if (mode === 'area') {
                    app.unkey('click', clickKey);
                    draw.clear();
                    draw.active();
                }
            })
            $('#analy-amount-clear').on('click',function (){
                analyzeQueued = false;
                app.endAnalySunAmount(); // 분석 종류 후 해당 함수를 사용해야 그려진 분석 메시가 지워진다.
                removePOI();
                $('#result').empty();
                let features = draw.getFeatures();
                if(features && features.length > 0 )
                    features.forEach(feature =>{
                        draw.removeFeature(feature);
                    })
                draw.deactive();
                $('input[name="mode"][value="map"]').prop('checked', true).trigger('change');
            })
    
            let poiCount = 0;
    
            function addTarget(e) {
                let world = app.closestPointAtPixel(e); //클릭한 지점의 3D 좌표
                if (poiList !== undefined) {
                    let poi = new GeOnDT.geom.U3dPOI({
                        position: world,
                        image: 'image/marker.png',
                        label: '분석지점 ' + poiCount++ + '번',
                        depthTest : false
                    });
                    if (poi.labelPoi) poi.labelPoi.visible = labelsVisible;
                    app.addPOI(poi);
                    poiList.push(poi);
                    pendingPois.add(poi);
                    updateSelection();
                    analyzePendingPoints();
                }
            }
    
            let draw = new GeOnDT.UDraw();
            draw.setApp(app);
            draw.setGeometryType('Polygon');
            draw.on('end', function (e) {
                let drawFeature = e.data;
                let geom = drawFeature.getGeometry();
                let coords = geom.getCoordinates()[0];
    
                draw.clear();
                draw.deactive();
                $('.btn-draw').removeClass('active');
    
                if (coords.length > 2) {
                    let points = getGridPoints(drawFeature.getGeometry());
                    for (let i = 0; i < points.length; i++) {
                        let poi = new GeOnDT.geom.U3dPOI({
                            position: points[i],
                            image: 'image/marker.png',
                            label: "영역 분석 " +  poiCount++ + "번"
                        });
                        if (poi.labelPoi) poi.labelPoi.visible = labelsVisible;
                        app.addPOI(poi);
                        poiList.push(poi);
                        pendingPois.add(poi);
                    }
                    updateSelection();
                    analyzePendingPoints();
                } else {
                    alert('선택 지점이 3 이상이여야 합니다.');
                    draw.removeFeature(drawFeature);
                }
                $('input[name="mode"][value="map"]').prop('checked', true).trigger('change');
            })
    
            function getGridPoints(geometry) {
                let nx = 10, ny = 10;
                let box = geometry.getExtent();
                let minX = box[0], maxY = box[3];
                let dx = (box[2] - box[0]) / nx;
                let dy = (box[3] - box[1]) / ny;
    
                let result = [];
                for (let j = 0; j < ny; j++) {
                    for (let i = 0; i < nx; i++) {
                        let x = minX + dx * i;
                        let y = maxY - dy * j;
                        if (geometry.containsXY(x, y)) {
                            let vec3 = app.geographicToVector3({x: x, y: y, z: 0});
                            vec3.z = app.getRenderHeightAtPoint(vec3); //렌더링시 높이값
                            result.push(vec3);
                        }
                    }
                }
                return result;
            }
    
            function removePOI() {
                pendingPois.clear();
                if (poiList && poiList.length > 0) {
                    poiList.forEach(function (poi) {
                        if (poi) {
                            app.removePOI(poi);
                        }
                    })
                    poiList = [];
                }
                updateSelection();
            }

            function updateSelection() {
                $('#analysisSunAmount-target-count').text('전체 ' + poiList.length + '개 · 대기 ' + pendingPois.size + '개');
                $('#analy-amount').prop('disabled', isAnalyzing || pendingPois.size === 0)
                    .text(isAnalyzing ? '분석 중…' : '새 지점 분석');
            }
    
            function minuteToString(ms) {
                let h = Math.floor(ms / 60);
                let m = ms - (h * 60);
                return pad(h, 2) + ':' + pad(m, 2);
            }
    
            function pad(n, width) {
                n = n + '';
                return n.length >= width ? n : new Array(width - n.length + 1).join('0') + n;
            }
    
            function getCurrentTime() {
                let curTime = app.getTimeSun();
                printTime(curTime);
                return curTime;
            }
    
            function printTime(date) {
                if (date === undefined) return;
                $('#current-time').text(date.format('yyyy-MM-dd HH:mm'));
            }
    
            function printAmount(poi, result, start, end) {
                const row = $('<tr>', {class: 'analysisSunAmount-result'});
                $('<th>', {scope: 'row'}).text(poi.label).appendTo(row);
                const total = $('<td>', {class: 'analysisSunAmount-total'}).appendTo(row);
                const actions = $('<td>', {class: 'analysisSunAmount-result-actions'}).appendTo(row);
                const detailButton = $('<button>', {
                    type: 'button',
                    class: 'btn',
                    'aria-label': poi.label + ' 상세',
                    'aria-expanded': 'false'
                }).text('상세').appendTo(actions);
                const removeButton = $('<button>', {
                    type: 'button',
                    class: 'btn',
                    'aria-label': poi.label + ' 삭제'
                }).text('삭제').appendTo(actions);

                const detailRow = $('<tr>', {class: 'analysisSunAmount-result-detail'}).prop('hidden', true);
                const detail = $('<td>', {colspan: 3}).appendTo(detailRow);
                $('<p>', {class: 'analysisSunAmount-result-range'})
                    .text('분석 범위 ' + start.format('yyyy-MM-dd HH:mm') + ' → ' + end.format('HH:mm')).appendTo(detail);
                $('<p>', {class: 'analysisSunAmount-interval-count'})
                    .text(result.length === 0 ? '일조 시간대 없음' : '일조 시간대 ' + result.length + '개').appendTo(detail);
                const intervals = $('<ol>', {class: 'analysisSunAmount-intervals'}).appendTo(detail);
                let totalAmount = 0;

                for (const data of result) {
                    const interval = $('<li>').appendTo(intervals);
                    $('<span>').text(data.start.format('HH:mm:ss') + ' → ' + data.end.format('HH:mm:ss')).appendTo(interval);
                    $('<strong>').text(data.amount + '분').appendTo(interval);
                    totalAmount += data.amount;
                }
                total.text(totalAmount + '분');
                $('#result').append(row, detailRow);

                detailButton.on('click', function () {
                    const expanded = detailRow.prop('hidden');
                    const action = expanded ? '접기' : '상세';
                    detailRow.prop('hidden', !expanded);
                    detailButton.text(action).attr({
                        'aria-label': poi.label + ' ' + action,
                        'aria-expanded': String(expanded)
                    });
                });

                removeButton.on('click', function () {
                    const index = poiList.indexOf(poi);
                    if (index !== -1) {
                        app.removePOI(poi);
                        app.removeAnalySunAmount(poi.label); // 일조량 분석 mesh 제거
                        pendingPois.delete(poi);
                        poiList.splice(index, 1);
                    }
                    row.add(detailRow).remove();
                    updateSelection();
                });
            }
    
            function getDateFromString(dateString, timeString) {
                let year = Number(dateString.split('-')[0]);
                let month = Number(dateString.split('-')[1]);
                let day = Number(dateString.split('-')[2]);
                let hour = Number(timeString.split(':')[0]);
                let minute = Number(timeString.split(':')[1]);
                let date = new Date(year, pad(month - 1, 2), pad(day, 2));
                date.setHours(hour);
                date.setMinutes(minute);
                return date;
            }
    
            function initU3fModelLayers(name) {
                try {
                    let groupLayer = app.createGroupLayer({
                        maxlevel: 19,
                        minlevel: 17,
                        name: name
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
                                    makeU3FPackage: 1
                                }, window.location.origin);
                                let subLayer = app.create3DFModelLayer(options);
                                if(subLayer){
                                    subLayer.ready.then(function (layer) {
                                        groupLayer.addLayer(subLayer);
                                        if(i === infos.length -1){
                                            console.log("u3f model layer load");
                                            app.showLayer(groupLayer.getName(),true);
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
        };

    await __runLegacyReadyCallback();
    return {app: context.app};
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
