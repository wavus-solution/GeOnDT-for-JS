/**
 * 알람 설정 행을 생성하고 화면의 입력을 분석 기능에 전달합니다.
 * @param {GeOnDTExampleContext} context 공통 실행 환경
 * @param {{analy: UAnalyAlarm, runAlarm: Function}} example 지도에 연결한 알람 분석과 실행 함수
 * @returns {function(): void} 이 예제의 입력과 목록 갱신 구독을 해제하는 함수
 */
export function initializeUI(context, example) {
    const {analy, runAlarm} = example;
    const root = context.elements.root;
    const toggle = context.elements.rail.querySelector('#analy-bnt');
    const panel = root.querySelector('#analy-popup');
    const list = panel.querySelector('.alarm-target-list');
    const details = panel.querySelector('.detail-target-list');
    const controller = new AbortController();
    const {signal} = controller;

    function showPanel(open) {
        panel.style.display = open ? 'block' : 'none';
        panel.setAttribute('aria-hidden', String(!open));
        toggle.classList.toggle('active', open);
        toggle.setAttribute('aria-pressed', String(open));
    }

    // 건물 UID에는 따옴표와 URL이 들어갈 수 있습니다. HTML이나 선택자에 끼워 넣지 않고
    // 행에 원문을 한 번만 저장합니다. 화면에서는 짧은 이름으로 건물을 구분합니다.
    function createRow(template, id, label) {
        const row = root.querySelector(template).content.firstElementChild.cloneNode(true);
        row.dataset.alarmId = id;
        row.querySelector('.alarm-name').textContent = label;
        return row;
    }

    function createAlarmRow(id, label, isPoi) {
        const row = createRow('#alarm-row-template', id, label);
        const template = isPoi ? '#poi-alarm-template' : '#model-alarm-template';
        row.querySelector('.alarm-settings').append(root.querySelector(template).content.cloneNode(true));
        // POI마다 독립된 라디오 그룹을 사용합니다.
        for (const radio of row.querySelectorAll('.alarm-type')) radio.name = 'poi-type-' + id;
        row.querySelector('.btn-alarm-run').addEventListener('click', () => runRow(row));
        row.querySelector('.btn-alarm-stop').addEventListener('click', () => analy.stopAlarmById(row.dataset.alarmId));
        row.querySelector('.btn-alarm-remove').addEventListener('click', () => {
            analy.removeAlarm(row.dataset.alarmId);
            row.remove();
        });
        row.querySelector('.btn-detail-cursor')?.addEventListener('click', () => {
            analy.addDetailList(row.dataset.alarmId);
            renderDetails();
        });
        return row;
    }

    // 개별 실행과 체크한 행의 일괄 실행은 같은 입력값을 사용합니다.
    function runRow(row) {
        runAlarm(row.dataset.alarmId, {
            count: row.querySelector('.countResult').valueAsNumber,
            speed: row.querySelector('.speedResult').valueAsNumber,
            type: row.querySelector('.model-alarm-type, .alarm-type:checked').value,
            color: row.querySelector('[name="stroke"]')?.value
        });
    }

    function createDetailRow(id) {
        const row = createRow('#alarm-detail-template', id, 'POI ' + id);
        row.querySelector('.btn-detail-comfirm').addEventListener('click', () => {
            analy.addDetailOpt(row.dataset.alarmId,
                row.querySelector('.xSizeInput').valueAsNumber,
                row.querySelector('.ySizeInput').valueAsNumber,
                row.querySelector('.heightSizeInput').valueAsNumber,
                row.querySelector('.imageInput').value);
        });
        row.querySelector('.btn-detail-remove').addEventListener('click', () => {
            analy.removeDetailList(row.dataset.alarmId);
            renderDetails();
        });
        return row;
    }

    // 갱신 전에 존재하던 행은 그대로 사용해 알람 타입, 횟수, 체크 상태를 유지합니다.
    // 사라진 대상은 DOM과 함께 정리하므로 별도의 설정 저장소가 필요 없습니다.
    function renderDetails() {
        const previous = new Map([...details.children].map(row => [row.dataset.alarmId, row]));
        const rows = analy.getDetailList().map(id => previous.get(String(id)) ?? createDetailRow(id));
        details.replaceChildren(...rows);
        if (!rows.length) details.textContent = '추가된 상세 옵션이 없습니다.';
    }

    function renderList() {
        const previous = new Map([...list.children].map(row => [row.dataset.alarmId, row]));
        const rows = analy.getPOIGroupChildren().map(poi =>
            previous.get(String(poi.id)) ?? createAlarmRow(poi.id, 'POI ' + poi.id, true));
        for (const [index, model] of analy.getModelGroupChildren().entries()) {
            const id = model.isGroup ? model.name : model.getUid();
            const label = model.name && model.name !== model.getUid?.() ? model.name : '건물 ' + (index + 1);
            rows.push(previous.get(id) ?? createAlarmRow(id, label, false));
        }
        list.replaceChildren(...rows);
        if (!rows.length) list.textContent = '추가된 알람이 없습니다.';
        renderDetails();
    }

    function reset() {
        analy.deactive();
        analy.removeAllAlarm();
        panel.querySelector('.basic[value="pan"]').checked = true;
        renderList();
    }

    showPanel(panel.style.display !== 'none');
    toggle.addEventListener('click', () => showPanel(panel.style.display === 'none'), {signal});
    panel.querySelector('.popup-exit').addEventListener('click', () => showPanel(false), {signal});
    for (const input of panel.querySelectorAll('.basic')) {
        input.addEventListener('change', () => {
            if (input.value === 'pan') {
                analy.deactive();
                return;
            }
            // 기본 모드로 돌아가면 분석기의 구독도 해제되므로 입력을 시작할 때 다시 연결합니다.
            analy.passToClickEvent(renderList);
            analy.setType(input.value);
            analy.active();
        }, {signal});
    }
    panel.querySelector('#reset').addEventListener('click', reset, {signal});
    panel.querySelector('.btn-remove-all').addEventListener('click', reset, {signal});
    panel.querySelector('.btn-stop-all-alarm').addEventListener('click', () => analy.stopAllAlarm(), {signal});
    panel.querySelector('.btn-alarm-select').addEventListener('click', () => {
        for (const checked of list.querySelectorAll('[name="selectBox"]:checked')) {
            runRow(checked.closest('.edit-item'));
        }
    }, {signal});
    panel.querySelector('.btn-removeDetail-all').addEventListener('click', () => {
        analy.removeAllDetailOpt();
        renderDetails();
    }, {signal});

    renderList();
    return () => {
        controller.abort();
        analy.off('click', renderList);
        list.replaceChildren();
        details.replaceChildren();
    };
}
