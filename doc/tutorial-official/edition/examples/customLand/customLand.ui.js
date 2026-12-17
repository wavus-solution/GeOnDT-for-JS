/**
 * 자동 이관된 기존 예제의 대표 패널 상태를 연결합니다.
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 * @returns {function(): void} UI 정리 함수
 */
export function initializeUI(context, example) {
    const root = context.elements.root;
    const rail = context.elements.rail || document;
    const app = context.app;
    const toggle = rail.querySelector('[data-legacy-toggle-state]');
    const panel = root.querySelector('.legacy-main-feature-panel');
    const legacyUiListeners = [];
    if (panel) legacyUiListeners.push(connectLandTabs(panel));

    const homePositon = {lat: 126.9395, lon: 37.52, height: 450, left: 2, down: 60}
    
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
            if (toggle && panel) setLegacyPanelOpen(toggle, panel, isOpen);
        }
    
        $(document).on('click.geondtExampleUi', '#analy-bnt', function (e) {
            if (toggle && panel) setLegacyPanelOpen(toggle, panel, !toggle.classList.contains('active'));
        });
    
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
    
        $(function () {
            $('#analy-popup').draggable();
            $('.popup-exit').on('click.geondtExampleUi', function () {
                if (toggle && panel) setLegacyPanelOpen(toggle, panel, false);
            });
        });
    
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

    if (toggle && panel) {
        setLegacyPanelOpen(toggle, panel, panel.style.display !== 'none');

    }

    return function cleanupExampleUI() {
        for (const removeListener of legacyUiListeners.reverse()) removeListener();
    };
}

/**
 * 편집 패널의 탭 선택, 방향키 이동과 본문 표시를 동기화합니다.
 *
 * @param {Element} popup 지표면 편집 패널
 * @returns {function(): void} 탭 이벤트 정리 함수
 */
function connectLandTabs(popup) {
    const tabs = /** @type {HTMLButtonElement[]} */ (
        Array.from(popup.querySelectorAll('.land-tabs[role="tablist"] button[role="tab"]'))
    );
    const panels = Array.from(popup.querySelectorAll('[role="tabpanel"]'));

    /** @param {number} selected 선택한 탭의 위치 */
    function selectTab(selected) {
        tabs.forEach((tab, index) => {
            const active = index === selected;
            tab.setAttribute('aria-selected', String(active));
            tab.tabIndex = active ? 0 : -1;
            const panel = panels.find(candidate => candidate.id === tab.getAttribute('aria-controls'));
            panel?.toggleAttribute('hidden', !active);
        });
    }

    const removeListeners = tabs.map((tab, index) => {
        const onClick = () => selectTab(index);

        /** @param {KeyboardEvent} event 현재 탭의 방향키 입력 */
        function onKeyDown(event) {
            let next;
            if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
            else if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = tabs.length - 1;
            else return;

            event.preventDefault();
            event.stopPropagation();
            selectTab(next);
            tabs[next].focus({preventScroll: true});
        }

        tab.addEventListener('click', onClick);
        tab.addEventListener('keydown', onKeyDown);
        return () => {
            tab.removeEventListener('click', onClick);
            tab.removeEventListener('keydown', onKeyDown);
        };
    });
    return () => removeListeners.forEach(remove => remove());
}

/**
 * 무거운 레거시 Main 초기화 전에 패널 이벤트를 연결합니다.
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {function(): void} UI 정리 함수
 */
export function initializeUIBeforeMain(context) {
    return initializeUI(context, {});
}

/**
 * 패널의 표시·접근성·입력 가능 상태와 도구 버튼의 열림 상태를 함께 맞춥니다.
 * 닫을 때 패널 내부에 포커스가 있으면 숨기기 전에 도구 버튼으로 옮깁니다.
 *
 * @param {HTMLElement} toggle 패널 도구 버튼
 * @param {HTMLElement} panel 대표 기능 패널
 * @param {boolean} open 열림 여부
 */
function setLegacyPanelOpen(toggle, panel, open) {
    if (!open && panel.contains(panel.ownerDocument.activeElement)) {
        toggle.focus({preventScroll: true});
    }
    panel.inert = !open;
    // 화면을 열어도 초기 aria-hidden이 남아 입력칸을 숨기지 않도록 같은 경로에서 갱신합니다.
    if (open) panel.removeAttribute('aria-hidden');
    else panel.setAttribute('aria-hidden', 'true');
    panel.style.display = open ? '' : 'none';
    toggle.classList.toggle('active', open);
    toggle.setAttribute('aria-pressed', String(open));
}
