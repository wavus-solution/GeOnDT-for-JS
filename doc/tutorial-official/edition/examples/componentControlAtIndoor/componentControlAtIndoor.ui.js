/**
 * 대표 기능 패널과 컴포넌트 추가 탭을 초기화합니다.
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {function(): void} UI 정리 함수
 */
export function initializeUI(context) {
    const root = context.elements.root;
    const cleanupCallbacks = [];

    const unbindPanel = context.legacyPanel?.bind();
    if (unbindPanel) cleanupCallbacks.push(unbindPanel);

    const jquery = window.jQuery;
    if (typeof jquery === 'function') {
        const detailPanel = jquery(root.querySelector('#detailInfo-popup'));
        if (detailPanel.length && typeof detailPanel.draggable === 'function' && !detailPanel.hasClass('ui-draggable')) {
            detailPanel.draggable();
            cleanupCallbacks.push(() => detailPanel.draggable('destroy'));
        }
        jquery(root.querySelector('#set-align')).prop('disabled', true);
    }

    //+ 컴포넌트 추가 탭: 탭을 누르거나 방향키(←·→·Home·End)로 이동하면 해당 탭 내용만 표시합니다.
    const tablist = root.querySelector('#indoor-component-tablist');
    if (tablist) {
        const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
        const onTabClick = event => {
            const tab = event.target.closest('[role="tab"]');
            if (tab && tablist.contains(tab)) selectComponentTab(tabs, tab, false);
        };
        const onTabKeydown = event => {
            const index = tabs.indexOf(/** @type {HTMLElement} */ (event.target));
            if (index < 0) return;
            const next = {
                ArrowRight: tabs[(index + 1) % tabs.length],
                ArrowLeft: tabs[(index - 1 + tabs.length) % tabs.length],
                Home: tabs[0],
                End: tabs[tabs.length - 1]
            }[event.key];
            if (!next) return;
            event.preventDefault();
            selectComponentTab(tabs, next, true);
        };
        tablist.addEventListener('click', onTabClick);
        tablist.addEventListener('keydown', onTabKeydown);
        cleanupCallbacks.push(() => {
            tablist.removeEventListener('click', onTabClick);
            tablist.removeEventListener('keydown', onTabKeydown);
        });
    }

    return function cleanupExampleUI() {
        for (const cleanup of cleanupCallbacks.splice(0).reverse()) cleanup();
    };
}

/**
 * 무거운 레거시 Main 초기화 전에 패널 이벤트를 연결합니다.
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {function(): void} UI 정리 함수
 */
export function initializeUIBeforeMain(context) {
    return initializeUI(context);
}

/**
 * 컴포넌트 추가 탭을 바꾸고, 이전 탭의 작업을 종료할 수 있도록 전환 이벤트를 전달합니다.
 * @param {Array<HTMLElement>} tabs 탭 버튼 목록
 * @param {HTMLElement} selectedTab 선택할 탭 버튼
 * @param {boolean} focus 선택한 탭에 포커스를 옮길지 여부
 */
function selectComponentTab(tabs, selectedTab, focus) {
    const changed = selectedTab.getAttribute('aria-selected') !== 'true';
    for (const tab of tabs) {
        const selected = tab === selectedTab;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        const tabpanel = document.getElementById(tab.getAttribute('aria-controls') || '');
        if (tabpanel) tabpanel.hidden = !selected;
    }
    if (changed) selectedTab.dispatchEvent(new Event('indoor-component-tab-change', {bubbles: true}));
    if (focus) selectedTab.focus();
}
