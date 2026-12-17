/**
 * 경로 스타일 슬라이더의 현재 값을 표시합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {function(): void} 입력 이벤트 정리 함수
 */
export function initializeUI(context) {
    const root = context.elements.root;
    const removeListeners = [];

    for (const input of root.querySelectorAll('input[data-route-output]')) {
        if (!(input instanceof HTMLInputElement)) continue;
        const output = root.querySelector('#' + input.dataset.routeOutput);
        if (!output) continue;

        const updateValue = () => {
            output.textContent = input.hasAttribute('data-route-percent')
                ? Math.round(Number(input.value) * 100) + '%'
                : input.value;
        };

        updateValue();
        input.addEventListener('input', updateValue);
        removeListeners.push(() => input.removeEventListener('input', updateValue));
    }

    return function cleanupExampleUI() {
        for (const removeListener of removeListeners) removeListener();
    };
}

/**
 * 지도 초기화 전에 슬라이더의 값 표시를 연결합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {function(): void} 입력 이벤트 정리 함수
 */
export function initializeUIBeforeMain(context) {
    return initializeUI(context);
}
