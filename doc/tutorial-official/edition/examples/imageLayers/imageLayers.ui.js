/**
 * 예제의 배경지도 체크박스와 렌더 순서 입력을 직접 생성한 레이어에 연결합니다.
 *
 * @param {Readonly<Record<string, unknown>>} context 실행 컨텍스트
 * @param {Record<string, unknown>} example Main에서 생성한 레이어
 * @returns {function(): void} UI 이벤트 정리 함수
 */
export function initializeUI(context, example) {
    const panel = context.elements.root.querySelector('#image-layers-panel');
    const ownerDocument = panel.ownerDocument;
    const errorMessage = panel.querySelector('[data-image-layer-error]');
    const operations = new WeakMap();
    let disposed = false;

    function synchronize() {
        for (const checkbox of panel.querySelectorAll('[data-image-layer]')) {
            const key = checkbox.dataset.imageLayer;
            const layer = example.layers[key];
            const visible = layer.getVisible();
            checkbox.disabled = layer.isDisposed();
            checkbox.checked = visible;
            checkbox.closest('.common-layer-option').querySelector('[data-image-layer-state]').textContent = visible ? '표시 중' : '숨김';
            const input = panel.querySelector(`[data-image-layer-order="${key}"]`);
            input.disabled = layer.isDisposed();
            if (ownerDocument.activeElement !== input) input.value = String(layer.getRenderOrder());
        }
    }

    function reportError(error) {
        errorMessage.textContent = '레이어를 표시하지 못했습니다. 지도 서버 연결 상태를 확인하세요.';
        errorMessage.hidden = false;
        console.error('이미지 레이어 표시 실패:', error);
    }

    function updateRenderOrder(event) {
        const input = event.target;
        if (!input.matches('[data-image-layer-order]')) return;
        const layer = example.layers[input.dataset.imageLayerOrder];
        const order = input.valueAsNumber;
        if (Number.isFinite(order)) {
            if (layer.getRenderOrder() !== order) layer.setRenderOrder(order);
        } else if (event.type === 'change') {
            input.value = String(layer.getRenderOrder());
        }
    }

    async function handleChange(event) {
        const checkbox = event.target;
        if (!checkbox.matches('[data-image-layer]')) {
            updateRenderOrder(event);
            return;
        }
        const operation = (operations.get(checkbox) || 0) + 1;
        operations.set(checkbox, operation);
        const layer = example.layers[checkbox.dataset.imageLayer];
        errorMessage.hidden = true;
        try {
            const visibility = context.app.showLayer(layer.getName(), checkbox.checked);
            synchronize();
            await visibility;
            if (disposed || operations.get(checkbox) !== operation) return;
            synchronize();
        } catch (error) {
            if (disposed || operations.get(checkbox) !== operation) return;
            synchronize();
            reportError(error);
        }
    }

    panel.addEventListener('input', updateRenderOrder);
    panel.addEventListener('change', handleChange);
    synchronize();
    example.initialVisibility.then(() => {
        if (!disposed) synchronize();
    }, error => {
        const satellite = panel.querySelector('[data-image-layer="satellite"]');
        if (!disposed && !operations.has(satellite)) reportError(error);
    });

    const rail = context.elements.rail || ownerDocument;
    const button = rail.querySelector('[data-panel-target="image-layers-panel"]');
    if (button && button.getAttribute('aria-expanded') !== 'true') button.click();

    return function cleanupImageLayerUI() {
        disposed = true;
        panel.removeEventListener('input', updateRenderOrder);
        panel.removeEventListener('change', handleChange);
    };
}
