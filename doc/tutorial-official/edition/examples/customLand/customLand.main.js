/**
 * 공용 런타임에서 준비한 지도에서 지표면 편집 예제를 초기화합니다.
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {Promise<Record<string, unknown>>} 예제 상태
 */
export async function initialize(context) {
    const {app, layers} = context;

        const __runLegacyReadyCallback = function () {
            if (window.location.hostname === 'localhost') {
                app.createDebugCanvas();
            }

            let analy = app.getAnalysis('CustomLand');
            window.analy = analy;
            let vertexList = [];
            const terrainEditor = analy.getTerrainEditor();

            const previousTest = window.test;
            let testRunning = false;
            let testDisposed = false;

            /**
             * 여의도 부근 약 20만m²(0.2km²)를 높이 100m·기울기 1의 경사면으로 편집하고 토공량을 반환합니다.
             * 기존 test 지형을 교체하며 분석 중 재호출과 예제 종료 후 호출은 거부합니다.
             *
             * @returns {Promise<import('@union3d/analy/CustomLand').CustomLand>} 편집·토공량 분석을 마친 지형
             */
            async function runTest() {
                if (testDisposed) throw new Error('종료된 지표면 편집 예제입니다.');
                if (testRunning) throw new Error('test 분석이 진행 중입니다. 완료 후 다시 호출하십시오.');
                testRunning = true;
                try {
                    await Promise.all([terrainActionQueue, analy.finishDynamicEditInput(),
                        analy.finishBrushInput().finally(() => { analy.setBrushInput(null); })]);
                    await layers.terrain.ready;
                    if (testDisposed) throw new Error('test 분석 준비 중 예제가 종료되었습니다.');
                    const id = 'test';
                    const center = [126.9395, 37.52];
                    const areaKm2 = 0.2;
                    const projectedCenter = __GEONDT__.ol.proj.transform(center, 'EPSG:4326', 'EPSG:3857');
                    // 메르카토르 좌표의 길이 왜곡을 중심 위도의 축척으로 보정합니다.
                    const halfSize = Math.sqrt(areaKm2 * 1000000) / 2 / Math.cos(center[1] * Math.PI / 180);
                    const geoVertex = [
                        [projectedCenter[0] - halfSize, projectedCenter[1] - halfSize],
                        [projectedCenter[0] + halfSize, projectedCenter[1] - halfSize],
                        [projectedCenter[0] + halfSize, projectedCenter[1] + halfSize],
                        [projectedCenter[0] - halfSize, projectedCenter[1] + halfSize]
                    ].map(coord => {
                        const lonlat = __GEONDT__.ol.proj.transform(coord, 'EPSG:3857', 'EPSG:4326');
                        return {x: lonlat[0], y: lonlat[1], z: 0};
                    });

                    if (analy.getCustomLand(id)) analy.removeEditLandById(id);
                    const startedAt = performance.now();
                    await analy.addCustomLand({
                        id,
                        name: 'test',
                        geoVertex,
                        height: 100,
                        inclineEdit: true,
                        inclineRate: 1,
                        insideIncline: false,
                        insidePrecision: 10,
                        useTexture: true
                    });
                    if (testDisposed) throw new Error('test 분석 중 예제가 종료되었습니다.');
                    const editFinishedAt = performance.now();
                    const land = await analy.getVolume(id);
                    if (testDisposed) throw new Error('test 분석 중 예제가 종료되었습니다.');
                    if (!land) throw new Error('test 지형의 토공량 분석 결과가 없습니다.');
                    const finishedAt = performance.now();
                    const elapsedMs = finishedAt - startedAt;
                    printLandEdit();
                    console.log(id, '원본부피 :', land.beforeVolume);
                    console.log(id, '편집부피 :', land.volume);
                    const diff = land.getDifference();
                    console.log(id, '토공량(' + (diff > 0 ? '절토' : '성토') + '):', diff);
                    console.log(id, '경사면 원본부피 :', land.inclineBeforeVolume);
                    console.log(id, '경사면 편집부피 :', land.inclineVolume);
                    const inclineDiff = land.getInclineDifference();
                    console.log(id, '경사면 토공량(' + (inclineDiff > 0 ? '절토' : '성토') + '):', inclineDiff);
                    console.log(id, '편집 소요시간 :', (editFinishedAt - startedAt).toFixed(3), 'ms');
                    console.log(id, '토공량 소요시간 :', (finishedAt - editFinishedAt).toFixed(3), 'ms');
                    console.log(id, '전체 소요시간(편집+토공량) :', elapsedMs.toFixed(3), 'ms');
                    return land;
                } finally {
                    testRunning = false;
                    connectTerrainBrushInput();
                }
            }

            window.test = runTest;
    
    
            // 동적 고도편집 테스트
            window.THREE = app._THREE;
            let dynamicModeVersion = 0;
            let terrainActionCount = 0;
            let terrainActionQueue = Promise.resolve();
            analy.setDynamicEditInput({
                isEnabled: () => !testDisposed && !testRunning && terrainActionCount === 0
                    && $('#analy-popup input[value="dynamicEdit"]').is(':checked'),
                readSettings: () => ({sizeDegrees: Number($('#editSize').val()) / 10000, height: Number($('#editHeight').val())}),
                onError: error => {
                    setTerrainBrushStatus('동적 편집 실패: ' + (error instanceof Error ? error.message : String(error)));
                    console.error('동적 편집 반영 실패:', error);
                }
            });
            connectTerrainBrushInput();

            /**
             * 현재 패널 설정으로 분석의 브러시 입력을 연결합니다.
             */
            function connectTerrainBrushInput() {
                const mode = getTerrainBrushMode();
                if (testDisposed || app.isDisposed() || testRunning || terrainActionCount > 0 || !mode) return;
                try {
                    analy.setBrushInput({
                        mode,
                        radius: Number($('#terrain-brush-radius').val()),
                        strength: Number($(mode === 'smooth' ? '#terrain-brush-smooth-strength' : '#terrain-brush-strength').val()),
                        textureUrl: mode === 'smooth' ? undefined : 'default',
                        onStatus: setTerrainBrushStatus,
                        // 마우스 위치가 정해진 뒤 원을 설정하므로 도형 없이 생성합니다.
                        // createCursor: () => new GeOnDT.terrain.UTerrainStamp({visible: false, color: '#60a5fa', opacity: 0.18})
                    });
                } catch (error) {
                    analy.setBrushInput(null);
                    setTerrainBrushStatus('브러시 설정 실패: ' + error.message);
                    console.error('지형 브러시 설정 실패:', error);
                }
            }
            const unsubscribeTerrainEdits = terrainEditor.addChangeListener(() => {
                if (!testDisposed) printLandEdit();
            }, {includePreview: false});

            /**
             * 선택한 지형 브러시의 편집 모드를 반환합니다.
             *
             * @returns {'raise' | 'lower' | 'smooth' | null} 선택한 브러시 또는 선택 없음
             */
            function getTerrainBrushMode() {
                const mode = $('#analy-popup input[name="mode"]:checked').val();
                if (mode === 'terrainRaise') return 'raise';
                if (mode === 'terrainLower') return 'lower';
                if (mode === 'terrainSmooth') return 'smooth';
                return null;
            }

            /**
             * 편집 진행과 결과를 두 탭에서 볼 수 있는 상태 영역에 표시합니다.
             *
             * @param {string} message 표시할 상태
             */
            function setTerrainBrushStatus(message) {
                if (!testDisposed) $('#terrain-brush-status').text(message);
            }

            /**
             * 현재 스트로크와 동적 편집의 반영을 마친 뒤 편집 작업을 순서대로 실행합니다.
             *
             * @param {function(): (void | Promise<void>)} action 실행할 편집 작업
             * @param {boolean} [cancelStroke=false] 현재 스트로크 취소 여부
             * @returns {Promise<void>} 작업과 오류 표시 완료
             */
            function runTerrainAction(action, cancelStroke = false) {
                if (testDisposed || app.isDisposed()) return Promise.resolve();
                terrainActionCount++;
                const dynamicWork = analy.finishDynamicEditInput(cancelStroke);
                // 확정 반영이 끝난 뒤 입력을 해제해야 종료 중인 획을 취소하지 않습니다.
                const strokeWork = (cancelStroke ? analy.cancelBrushInput() : analy.finishBrushInput())
                    .finally(() => { analy.setBrushInput(null); });
                terrainActionQueue = Promise.all([terrainActionQueue, strokeWork, dynamicWork]).then(async () => {
                    if (testDisposed || app.isDisposed()) return;
                    await action();
                    printLandEdit();
                }).catch(error => {
                    setTerrainBrushStatus('편집 실패: ' + error.message);
                    console.error('지형 편집 실패:', error);
                }).finally(() => {
                    terrainActionCount--;
                    if (terrainActionCount === 0) connectTerrainBrushInput();
                });
                return terrainActionQueue;
            }

            $(document).on('input.terrainBrush change.terrainBrush', '#terrain-brush-radius, #terrain-brush-strength, #terrain-brush-smooth-strength', function () {
                void runTerrainAction(() => {});
            });

            $('.terrain-undo, .terrain-redo').on('click.terrainBrush', function () {
                const redo = $(this).hasClass('terrain-redo');
                void runTerrainAction(async () => {
                    const receipt = redo ? terrainEditor.redo() : terrainEditor.undo();
                    if (receipt) await receipt.applied;
                    setTerrainBrushStatus(receipt ? (redo ? '편집을 다시 실행했습니다.' : '편집을 취소했습니다.') : '더 이상 적용할 이력이 없습니다.');
                });
            });

            $(document).on('click.terrainBrush', '.btn-brush-remove, .btn-dynamic-remove, .btn-dynamic-update', function () {
                const row = $(this).closest('.edit-item');
                const editId = row.attr('data-terrain-edit-id');
                const height = Number(row.find('.update-height').val());
                const request = $(this).hasClass('btn-dynamic-update')
                    ? {kind: 'update', editId, definition: {operation: {kind: 'setHeight', height}}}
                    : {kind: 'remove', editId};
                void runTerrainAction(async () => {
                    await terrainEditor.commitChange(terrainEditor.prepareChange(request)).applied;
                });
            });

            const mapElement = document.getElementById('map');
            const moveDynamicCursor = event => $('.box').css({top: event.pageY - 7.5, left: event.pageX - 7.5});
            // 캔버스가 편집 중 포인터 전달을 막기 전에 사각 커서를 갱신합니다.
            mapElement.addEventListener('pointermove', moveDynamicCursor, true);
            // 동적 고도편집 테스트 end

            app.on('click', clickEvent);

            function clickEvent(e){
                if (getTerrainBrushMode()) return;
                // 미리보기처럼 종료 더블클릭의 첫 클릭만 꼭짓점으로 저장합니다.
                if (e.origin?.isTrusted === true && e.origin.detail > 1) return;
                if(overlay !== undefined){
                    removeOverlay();
                    analy.clear(false);
                    analy.deactive();
                    analy.active(); // 이벤트 등록
                }
                // '지형편집 모드' 라디오 버튼이 선택된 경우
                if ($('input[value=edit]:checked').val()) {
                    //+ 마우스 클릭한 지점에 해당하는 지형 픽셀 찾기
                    const intersects = app.intersectAtPixel(e, true);
                    if(!intersects || intersects.length === 0) return;
                    const vertex = intersects[0].point; //+ 해당하는 점중에 가장 가까운 점
                    const lonlat = app.vector3ToGeoGraphic(vertex); //+ 해당 점 위경도 죄표로 변환
                    vertexList.push(lonlat); //+ vertexList 추가
                }
            }


            //+ 마우스 더블 클릭시 동작하는  function
            app.on('dblclick',dblClickEvent);
            function dblClickEvent(e){
                if (getTerrainBrushMode()) return;
                if (overlay !== undefined) {
                    //+ 기존에 overlay가 있다면 제거
                    app.removeOverlay(overlay);
                    overlay = undefined;
                }

                // 사용자가 클릭한 지점(vertex)가 3개 이상이여야 함
                if (vertexList.length > 2) {
                    //더블클릭일때 오버레이 생성
                    createOverlay(app.pixelToGeographic(e));
                }else{
                    vertexList = [];
                }
            }


            //+ radio 버튼 클릭 event 등록
            //+ 지형편집 모드 - 'edit'
            //+ 동적 편집 - 'dynamicEdit'
            //+ 거리측정 - 'Distance',  app.activeAnalysis("Distance");
            $(document).on('click.terrainBrush', '#analy-popup input[name="mode"], #analy-popup .land-reset', function () {
                const target = this.classList.contains('land-reset') ? 'reset' : this.value;
                const version = ++dynamicModeVersion;
                if (testDisposed || app.isDisposed()) return;
                if (target === 'reset') $('#analy-popup input[value="pan"]').prop('checked', true);
                void runTerrainAction(() => {
                    // 초기화 뒤에 선택한 도구는 대기열에서 초기화가 끝난 다음 활성화합니다.
                    if (target !== 'reset' && version !== dynamicModeVersion) return;
                    $('.box').css('display', 'none');
                    analy.stopDraw();
                    analy.deactive();
                    app.deactiveAnalysis('Distance');
                    if (target === 'edit') {
                        analy.active();
                    } else if (target === 'dynamicEdit') {
                        $('.box').css('display', 'block');
                    } else if (target === 'Distance') {
                        app.activeAnalysis('Distance');
                    } else if (target === 'reset') {
                        analy.clear();
                        app.clearAnalysis('Distance');
                        setTerrainBrushStatus('편집 지형과 거리 측정을 초기화했습니다.');
                    }
                }, target === 'reset');
            });

            $(document).on('click.terrainBrush', '#analy-popup .btn-save-editLand', function () {
                void runTerrainAction(() => {
                    const fileName = 'customLand-edits.json';
                    const json = JSON.stringify(terrainEditor.exportState(), null, 2);
                    const url = URL.createObjectURL(new Blob([json], {type: 'application/json'}));
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = fileName;
                    link.hidden = true;
                    try {
                        document.body.append(link);
                        link.click();
                    } finally {
                        link.remove();
                        // 브라우저가 다운로드에 Blob URL을 사용할 시간을 확보합니다.
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                    }
                    setTerrainBrushStatus(fileName + ' 다운로드를 요청했습니다.');
                });
            });

            const loadButtonSelector = '#analy-popup .btn-load-editLand';
            $(document).on('click.terrainBrush', loadButtonSelector, function () {
                document.getElementById('land-state-file').click();
            });

            $(document).on('change.terrainBrush', '#land-state-file', function () {
                const file = this.files[0];
                this.value = '';
                if (file) importTerrainStateFile(file);
            });

            $(document).on('dragover.terrainBrush', loadButtonSelector, function (event) {
                const transfer = event.originalEvent?.dataTransfer;
                if (!transfer?.types.includes('Files')) return;
                event.preventDefault();
                transfer.dropEffect = 'copy';
                this.classList.add('is-drag-over');
            });

            $(document).on('dragleave.terrainBrush', loadButtonSelector, function (event) {
                if (!this.contains(event.relatedTarget)) this.classList.remove('is-drag-over');
            });

            $(document).on('drop.terrainBrush', loadButtonSelector, function (event) {
                this.classList.remove('is-drag-over');
                const files = event.originalEvent?.dataTransfer?.files;
                if (!files?.length) return;
                event.preventDefault();
                if (files.length !== 1) {
                    setTerrainBrushStatus('JSON 파일을 한 번에 하나만 놓아 주세요.');
                    return;
                }
                importTerrainStateFile(files[0]);
            });

            /** @param {File} file 선택하거나 놓은 편집 저장본 */
            function importTerrainStateFile(file) {
                if (!/\.json$/i.test(file.name)) {
                    setTerrainBrushStatus('편집 상태가 저장된 JSON 파일을 선택해 주세요.');
                    return;
                }
                void runTerrainAction(async () => {
                    const json = await file.text();
                    if (testDisposed || app.isDisposed()) return;
                    let state;
                    try {
                        state = JSON.parse(json);
                    } catch (error) {
                        throw new Error('JSON 파일 형식이 올바르지 않습니다.', {cause: error});
                    }
                    await terrainEditor.importState(state).applied;
                    setTerrainBrushStatus(file.name + '에서 지형 편집을 불러왔습니다.');
                });
            }

            // 모두 지우기 버튼
            $(document).on('click.terrainBrush', '#analy-popup .btn-remove-all', function () {
                void runTerrainAction(() => {
                    analy.removeEditLandAll();
                    analy.deactive();
                    if ($('input[value=edit]:checked').val()) analy.active();
                    setTerrainBrushStatus('편집 지형을 모두 삭제했습니다.');
                }, true);
            });


            // 지형편집 수정
            $(document).on('click.terrainBrush', '#analy-popup .btn-land-update', function () {
                void runTerrainAction(async () => {
                    const item = $(this).closest('.edit-item');
                    const uid = item.attr('target');
                    let customLand = analy.getCustomLand(uid); //+ id로 customeLand 얻기
                    const height = Number(item.find('.update-height').val());
                    const incline = item.find('.update-incline').val();
                    let opt = {
                        id: customLand.id,
                        height,
                        geoVertex: customLand.getVertex(),
                        inclineEdit: customLand.getInclineEdit(),
                        insideIncline: customLand.isInsideIncline(),
                        inclineRate: incline,
                        useTexture : true, //생성영역에 텍스쳐를 덮어쓸건지의 여부, 기본값 true
                        //textureUrl : 'texture.jpg'  //텍스쳐 url, 입력하지 않을 시, 기본 텍스쳐 적용
                    };
                    const startedAt = performance.now();
                    const workPromise = analy.editCustomLand(uid, opt);
                    if (!workPromise) return;
                    // 수정에 성공한 지형의 체적만 계산하고 같은 체인에서 실패를 처리합니다.
                    await workPromise.then(() => analy.getVolume(customLand.id)).then(function (land) {
                        const elapsedMs = performance.now() - startedAt;
                        console.log(customLand.id, '원본부피 :', land.beforeVolume);
                        console.log(customLand.id, '편집부피 :', land.volume);
                        let diff = land.getDifference();
                        console.log(customLand.id, '토공량(' + (diff > 0 ? '절토' : '성토') + '):', diff);

                        if (customLand.getInclineEdit()) {
                            console.log(customLand.id, '경사면 원본부피 :', land.inclineBeforeVolume);
                            console.log(customLand.id, '경사면 편집부피 :', land.inclineVolume);
                            let diff = land.getInclineDifference();
                            console.log(customLand.id, '경사면 토공량(' + (diff > 0 ? '절토' : '성토') + '):', diff);
                        }
                        console.log(customLand.id, '전체 소요시간(편집+토공량) :', elapsedMs.toFixed(3), 'ms');
                        printLandEdit(); //+ 지형편집 목록 갱신
                    }).catch(error => {
                        console.error('편집지형 수정 또는 체적 계산 실패:', error);
                    });
                });
            });

            // 지형편집 단일 삭제
            $(document).on('click.terrainBrush', '#analy-popup .btn-land-remove', function () {
                void runTerrainAction(() => {
                    const uid = $(this).closest('.edit-item').attr('target');
                    analy.removeEditLandById(uid);
                });
            });
    
    
            //DXF 예제 파일 Input 태그로 파일 읽기
            $(document).on('change.terrainBrush', '#analy-popup input[name="dxf"]', function () {
                let CRS = 'EPSG:5179'; //DXF의 좌표계 정보 (사용자 입력).
                let HEIGHT = 50; //지표면 편집 높이 (사용자 입력).
    
                const file = this.files[0];
                if (!file || testDisposed || app.isDisposed()) return;
                const reader = new FileReader();
                reader.onload = function (e) {
                    if (testDisposed || app.isDisposed()) return;
                    let parser = new GeOnDT.parser.UDxfParser();
                    //Ajax로 dxf파일 가져올 경우 텍스트로 읽어서 parser.parse()에 전달하여 수행
                    let dxfInfo = parser.parse(e.target.result); //DXF 파일내용 String
                    let entities = dxfInfo.entities;
                    for (let i = 0; i < entities.length; i++) {
                        let id = file.name + '_' + i;
                        dxfEntityToCustomLand(id, entities[i], CRS, HEIGHT)
                    }
                    let center = getDxfCenter(dxfInfo, CRS); //+ center 받아오기
                    app.flyTo({
                        x: center[0],
                        y: center[1]
                    }); //+ center로 이동
                };
    
                reader.readAsText(file);
            })
    
            ////////////////////////////////////////////////////////////////////////////////////////////////////////
            ///////////////////////////////////////// fucntion 선언 ////////////////////////////////////////////////
            ///////////////////////////////////////////////////////////////////////////////////////////////////////
    
            // 오버레이 예제 Start //////////////////////////////////////////////////////////////////////////////////
            let overlay;
    
            //+ 지형 편집 모드 선택 후 생성되는 overlay UI
            function createOverlay(latlon) {
    
                let html = `
                        <div class="u3-popup">
                            <div class="form-group form-inline form-group-sm" style="margin-top: 10px">
                                <label>이름</label>
                                <input class="form-control input-sm input-name" type="text">
                            </div>
                            <div class="form-group form-inline form-group-sm">
                                <label>높이</label>
                                <input class="form-control input-sm input-height" type="number">
                            </div>
                            <div class="form-group form-inline form-group-sm">
                                <label>경사면 추가 분석</label>
                                <input class="form-control input-sm input-inclineEdit" type="checkbox">
                            </div>
                            <div class="form-group form-inline form-group-sm div-incline" hidden>
                                <label>기울기</label>
                                <input class="form-control input-sm input-incline" type="number" value=1>
                            </div>
                            <div class="form-group form-inline form-group-sm div-incline" hidden>
                                <label>경사면 내부 생성</label>
                                <input class="form-control input-sm input-inside" type="checkbox">
                            </div>
                            <div class="form-group form-inline form-group-sm div-inside" hidden>
                                <label>내부생성 정확도</label>
                                <input class="form-control input-sm input-insidePrecision" type="number" value=10>
                            </div>
                            <div class="btn btn-default btn-xs btn-submit">확인</div>
                            <div class="btn btn-default btn-xs btn-cancel">취소</div>
                        </div>`;
    
                overlay = new GeOnDT.overlay.U3dOverlay({
                    name: 'inputOverlay',
                    element: html, //html
                    position: latlon, //위경도 좌표
                    autoAnchor: true //클릭지점에따라 앵커 자동변경
                });
                initOverlayEvent(overlay); //+ 오버레이 이벤트 등록
                app.addOverlay(overlay); //+ 지도에 오버레이 추가
                overlay.show(); //오버레이 display block
            }
    
    
            //오버레이 이벤트 등록
            function initOverlayEvent(overlay) {
                const element = overlay.getElement?.();
                const $element = $(element);
                $element.on('change', '.input-inclineEdit, .input-inside', function () {
                    const inclineEdit = $element.find('.input-inclineEdit').prop('checked');
                    const insideIncline = $element.find('.input-inside').prop('checked');
                    // 공통 편집기의 [hidden] 강제 숨김 규칙에 맞춰 속성 자체를 변경합니다.
                    $element.find('.div-incline').prop('hidden', !inclineEdit);
                    $element.find('.div-inside').prop('hidden', !inclineEdit || !insideIncline);
                    overlay.needUpdate();
                });
    
                //+ overlay 확인 버튼 클릭시 동작하는 function
                $element.on('click', '.btn-submit', function (e) {
                    let $root = $(e.target).closest('.u3-popup');
                    let id = $root.find('.input-name').val();   //+ 이름
                    let height = Number($root.find('.input-height').val()); //+ 높이
                    let inclineEdit = $root.find('.input-inclineEdit').is(':checked'); //+ 경사면 추가 분석 여부
                    let inclineRate = Number($root.find('.input-incline').val()); //+ 기울기
                    let insideIncline = $root.find('.input-inside').is(":checked"); //+ 경사면 내부 생성 / 외부 생성
                    let insidePrecision = Number($root.find('.input-insidePrecision').val()); //+ 경사면 생성 정확도
                    // 경사면 생성 정확도 -> 기본값은 10 , 값이 클수록 경사면 생성 정확도가 증가하지만 분석 소요 시간 증가 (20 아하의 값 권장!!)
                    let option = {
                        id: id, //편집지형 ID, 중복입역 불가
                        height: height, //편집 높이 (해발고도)
                        inclineEdit: inclineEdit, //경사면 생성 여부 ( true:false )
                        insideIncline: insideIncline, //경사면 생성시 내부/외부 생성 여부 ( true:false )
                        insidePrecision: insidePrecision, //경사면 내부 생성시 생성 정확도 (10)
                        inclineRate: inclineRate, //경사면의 경사 기울기 (1)
                        geoVertex: vertexList, //+ 편집 영역,
                        useTexture : true, //생성영역에 텍스쳐를 덮어쓸건지의 여부, 기본값 true
                        //textureUrl : 'texture.jpg'  //텍스쳐 url, 입력하지 않을 시, 기본 텍스쳐 적용
                    };
    
                    void runTerrainAction(async () => {
                        const startedAt = performance.now();
                        const workPromise = analy.addCustomLand(option);
                        if(workPromise){
                            await workPromise.then(()=>{
                                //부피 계산 수행 원본 데이터를 비동기로 호출해 계산
                                printLandEdit(); // 추가 완료 후 목록을 갱신합니다.
                                return analy.getVolume(id).then(function (land) {
                                    const elapsedMs = performance.now() - startedAt;
                                    console.log(id, '원본부피 :', land.beforeVolume);
                                    console.log(id, '편집부피 :', land.volume);
                                    let diff = land.getDifference();
                                    console.log(id, '토공량(' + (diff > 0 ? '절토' : '성토') + '):', diff);

                                    if (land.getInclineEdit()) {
                                        //+ 기울기가 존재할 경우
                                        console.log(id, '경사면 원본부피 :', land.inclineBeforeVolume);
                                        console.log(id, '경사면 편집부피 :', land.inclineVolume);
                                        let diff = land.getInclineDifference();
                                        console.log(id, '경사면 토공량(' + (diff > 0 ? '절토' : '성토') + '):', diff);
                                    }
                                    console.log(id, '전체 소요시간(편집+토공량) :', elapsedMs.toFixed(3), 'ms');
                                });
                            }).catch(function (error) {
                                console.error('편집지형 추가 또는 체적 계산 실패:', error);
                            });
                        }
                    });

                    removeOverlay();//+ overlay 제거
                });
                //+ overlay [취소] 버튼 클릭시 overlay 제거
                $element.on('click', '.btn-cancel', function (e) {
                    removeOverlay();//+ overlay 제거
                });
            }

            //오버레이 제거
            function removeOverlay() {
                if (overlay !== undefined) {
                    app.removeOverlay(overlay);
                    overlay = undefined;
                    vertexList = []; //+ 마우스 클릭 점들 저장한 좌표 배열 비우기
                    analy.cancelDrawFeature();
                    analy.areaPoiClear();
                }
            }

            // 오버레이 예제 END //////////////////////////////////////////////////////////////////////////////////

            /**
             * 영역 편집과 확정한 브러시·동적 편집 획을 편집 목록에 표시합니다.
             */
            function printLandEdit() {
                const list = $('#analy-popup .remove-target-list');
                const items = document.createDocumentFragment();
                for (const landEdit of analy.getCustomLandList()) {
                    const item = $('<div class="edit-item">').attr('target', landEdit.getId());
                    const fields = $('<div class="land-item-fields">').append(
                        $('<label>').text('높이 (m)').append($('<input type="number" class="update-height">').val(landEdit.getHeight()))
                    );
                    if (landEdit.getInclineEdit()) {
                        fields.append($('<label>').text('기울기').append(
                            $('<input type="number" class="update-incline">').val(landEdit.getInclineRate())
                        ));
                    }
                    item.append(
                        $('<strong class="land-item-title">').text(landEdit.getName()),
                        fields,
                        $('<div class="land-item-actions">').append(
                            $('<button type="button" class="land-button btn-land-update">').text('수정'),
                            $('<button type="button" class="land-button land-button--danger btn-land-remove">').text('삭제')
                        )
                    );
                    items.append(item[0]);
                }
                const brushLabels = {raise: '지형 높이기', lower: '지형 낮추기', smooth: '지형 다듬기', flatten: '지형 브러시'};
                for (const record of terrainEditor.list(analy.name)) {
                    const operation = record.operation;
                    const isDynamicEdit = record.region?.kind === 'rectangles' && operation.kind === 'setHeight';
                    if (!isDynamicEdit && operation.kind !== 'brush') continue;
                    const item = $('<div class="edit-item">').attr('data-terrain-edit-id', record.editId);
                    const actions = $('<div class="land-item-actions">');
                    if (isDynamicEdit) {
                        item.append(
                            $('<strong class="land-item-title">').text('동적 편집'),
                            $('<div class="land-item-fields">').append(
                                $('<label>').text('높이 (m)').append($('<input type="number" class="update-height">').val(operation.height))
                            )
                        );
                        actions.append(
                            $('<button type="button" class="land-button btn-dynamic-update">').text('수정'),
                            $('<button type="button" class="land-button land-button--danger btn-dynamic-remove">').text('삭제')
                        );
                    } else {
                        item.append(
                            $('<strong class="land-item-title">').text(brushLabels[operation.mode]),
                            $('<p class="land-item-detail">').text('반경 ' + operation.radius + 'm · 표본 ' + operation.samples.length + '개')
                        );
                        actions.append($('<button type="button" class="land-button land-button--danger btn-brush-remove">').text('삭제'));
                    }
                    items.append(item.append(actions)[0]);
                }
                if (!items.hasChildNodes()) {
                    items.append($('<p class="land-list-empty">').text('아직 편집한 지형이 없습니다.')[0]);
                }
                list.empty().append(items);
            }

            function dxfEntityToCustomLand(id, entity, crs, height) {
                let coords = [];
                let vertices = entity.vertices;
                for (let i = 0; i < vertices.length; i++) {
                    let coord = vertices[i];
                    if(!coord.x ||!coord.y) continue;
                    coord = __GEONDT__.ol.proj.transform([coord.x, coord.y], crs, 'EPSG:4326');
                    coords.push({
                        x: coord[0],
                        y: coord[1]
                    });
                }
                //+ EditLand 추가
                void runTerrainAction(async () => {
                    const startedAt = performance.now();
                    await analy.addCustomLand({
                        id: id,
                        height: height,
                        geoVertex: coords
                    }).then(() => analy.getVolume(id)).then(function (land) {
                        const elapsedMs = performance.now() - startedAt;
                        // 지형 추가와 체적 계산이 모두 성공한 뒤 결과를 출력합니다.
                        console.log(id, '원본부피 :', land.beforeVolume);
                        console.log(id, '편집부피 :', land.volume);
                        let diff = land.getDifference();
                        console.log(id, '토공량(' + (diff > 0 ? '절토' : '성토') + '):', diff);
                        console.log(id, '전체 소요시간(편집+토공량) :', elapsedMs.toFixed(3), 'ms');
                    }).catch(error => {
                        console.error('DXF 편집지형 추가 또는 체적 계산 실패:', error);
                    });
                });
            }
    
            //+ 중앙 좌표값 얻기
            function getDxfCenter(dxfInfo, crs) {
                let extent = [
                    dxfInfo.header.$EXTMIN.x,
                    dxfInfo.header.$EXTMIN.y,
                    dxfInfo.header.$EXTMAX.x,
                    dxfInfo.header.$EXTMAX.y
                ];
                extent = __GEONDT__.ol.proj.transformExtent(extent, crs, 'EPSG:4326');
                return [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2]
            }

            return function cleanupTest() {
                testDisposed = true;
                unsubscribeTerrainEdits();
                analy.setDynamicEditInput(null);
                mapElement.removeEventListener('pointermove', moveDynamicCursor, true);
                analy.setBrushInput(null);
                $(document).off('.terrainBrush');
                $('.terrain-undo, .terrain-redo').off('.terrainBrush');
                if (window.test !== runTest) return;
                if (previousTest === undefined) delete window.test;
                else window.test = previousTest;
            };
        };

    const cleanupTest = await __runLegacyReadyCallback();
    return {app: context.app, dispose: cleanupTest};
}

/**
 * 자동 이관 예제의 Lifecycle 정리 함수를 호출합니다.
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 */
export async function dispose(context, example) {
    if (example && typeof example.dispose === 'function') example.dispose();
}
