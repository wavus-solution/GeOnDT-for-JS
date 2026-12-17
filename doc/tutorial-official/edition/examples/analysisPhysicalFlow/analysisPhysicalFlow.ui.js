/**
 * 물리 흐름 분석 패널의 열기·닫기와 포커스 관리를 공통 런타임에 연결합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 * @returns {function(): void} UI 정리 함수
 */
export function initializeUI(context, example) {
    const root = context.elements.root;
    const app = context.app;
    const legacyUiListeners = [];

    const homePositon = {lat: 127.002, lon:37.473, height: 1000, left: 152.2, down:80}
    
        $(document).on('mouseover.geondtExampleUi', '.info-box', function (e) {
            $('.ex-explanation').show();
        });
    
        $(document).on('mouseout.geondtExampleUi', '.info-box', function (e) {
            $('.ex-explanation').hide();
        });
    
        $(document).on('click.geondtExampleUi', '#left-menu-bnt', function (e) {
            $(this).toggleClass('active');
            if ($(this).hasClass('active'))
                openLeftMenu(true);
            else
                openLeftMenu(false);
        });
    
        function openLeftMenu(isOpen) {
            if (isOpen) {
                $('#div-left-menu').css('width', '350px');
                $('.left-menu-bnt-img').css('rotate', '180deg');
            } else {
                $('#div-left-menu').css('width', '0');
                $('.left-menu-bnt-img').css('rotate', '0deg');
            }
            context.legacyPanel?.setOpen(isOpen);
        }
    
        $(document).on('click.geondtExampleUi', '#compass-image-id', function (event) {
            event.preventDefault();
            if (app === undefined) return;
            app.alignNorth();
        });
    
        $(document).on('click.geondtExampleUi', '.sub-category-tile', function (event) {
            if ($(this).hasClass('anlay')) return;
    
            event.preventDefault();
            if (app === undefined) return;
            let content = $(this).next();
            let btn = $(this).children()[1].children;
            $(this).toggleClass("active")
            if ($(this).hasClass("active")) {
                content.css("height", "100px");
                content.css("overflow", "auto");
                $(btn).children().css('rotate', '180deg');
            } else {
                content.css("height", "0");
                content.css("overflow", "hidden");
                $(btn).children().css('rotate', '0deg');
            }
        });
    
        $(document).on('click.geondtExampleUi', '#right-tbar-btn-zoomin', function (event) {
            event.preventDefault();
            if (app === undefined) return;
            app.zoomIn();
        });
    
        $(document).on('click.geondtExampleUi', '#right-tbar-btn-zoomout', function (event) {
            event.preventDefault();
            if (app === undefined) return;
            app.zoomOut();
        });
        $(document).on('click.geondtExampleUi', "#right-tbar-btn-flyto", function () {
            app.flyTo({x: homePositon.lat, y: homePositon.lon}, 2000);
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
    
        $(document).on('mouseover.geondtExampleUi', ".menu-btn", function (e) {
            e.preventDefault()
            $(this).next().show();
        });
    
        $(document).on('mouseout.geondtExampleUi', ".menu-btn", function (e) {
            e.preventDefault()
            $(this).next().hide();
        });

    if (window.jQuery) {
        legacyUiListeners.push(() => window.jQuery(document).off('.geondtExampleUi'));
        legacyUiListeners.push(() => window.jQuery(root).find('*').addBack().off('.geondtExampleUi'));
    }

    const unbindPanel = context.legacyPanel?.bind();
    if (unbindPanel) legacyUiListeners.push(unbindPanel);

    return function cleanupExampleUI() {
        for (const removeListener of legacyUiListeners.splice(0).reverse()) removeListener();
    };
}

/**
 * 분석 초기화 전에 패널 이벤트를 연결합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {function(): void} UI 정리 함수
 */
export function initializeUIBeforeMain(context) {
    return initializeUI(context, {});
}
