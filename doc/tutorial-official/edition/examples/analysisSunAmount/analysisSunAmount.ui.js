/**
 * 분석 대상 선택 모드에 맞는 지도 조작 안내를 표시합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @param {Record<string, unknown>} example 예제 상태
 * @returns {function(): void} UI 이벤트 정리 함수
 */
export function initializeUI(context, example) {
    const root = context.elements.root;
    const hints = {
        map: '지점 선택이나 영역 그리기로 분석 대상을 지정하세요.',
        target: '지도에서 지점을 클릭하면 자동으로 분석합니다. 기존 지점과 분석 결과는 유지됩니다.',
        area: '영역을 그리고 더블클릭으로 마치면 새 지점을 자동 분석합니다. 기존 지점과 분석 결과는 유지됩니다.'
    };

    function updateModeHint() {
        const mode = root.querySelector('input[name="mode"]:checked')?.value || 'map';
        root.querySelector('#analysisSunAmount-mode-hint').textContent = hints[mode];
    }

    $(root).on('change.sunAmountUi', 'input[name="mode"]', updateModeHint);
    updateModeHint();

    return function cleanupExampleUI() {
        $(root).off('.sunAmountUi');
    };
}

/**
 * 지도 초기화 전에 분석 패널의 조작 안내를 연결합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 공통 런타임 컨텍스트
 * @returns {function(): void} UI 이벤트 정리 함수
 */
export function initializeUIBeforeMain(context) {
    return initializeUI(context, {});
}
