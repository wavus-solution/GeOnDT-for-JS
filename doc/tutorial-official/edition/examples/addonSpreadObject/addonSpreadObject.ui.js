const MORPH_DURATION = 3;

function readGridData(text) {
    const data = JSON.parse(text);
    if (!Array.isArray(data) || !data.length) {
        throw new Error('격자 객체가 한 개 이상 포함된 JSON 배열을 입력하세요.');
    }
    data.forEach((entry, index) => {
        const validDimensions = Number.isSafeInteger(entry?.width) && entry.width > 0
            && Number.isSafeInteger(entry.height) && entry.height > 0;
        if (!validDimensions || !Array.isArray(entry.grid) || entry.grid.length !== entry.width * entry.height
            || !entry.grid.every(Number.isFinite)) {
            throw new Error((index + 1) + '번째 격자의 셀 개수와 수치 배열을 확인하세요.');
        }
        if (![entry.originX, entry.originY, entry.gridHeight, entry.time, entry.widthSize, entry.heightSize].every(Number.isFinite)
            || entry.widthSize <= 0 || entry.heightSize <= 0 || entry.time < 0
            || (index > 0 && entry.time < data[index - 1].time)) {
            throw new Error((index + 1) + '번째 격자의 좌표, 크기, 높이와 시간 순서를 확인하세요.');
        }
    });
    return data;
}

/**
 * @param {GeOnDTExampleContext} context 예제 패널에 접근하는 컨텍스트
 * @param {Awaited<ReturnType<import('./addonSpreadObject.main.js').initialize>>} example 현재 분석 동작
 */
export function initializeUI(context, example) {
    const root = context.elements.root;
    const query = selector => root.querySelector(selector);
    const controller = new AbortController();
    const listen = (element, event, callback) =>
        element.addEventListener(event, callback, {signal: controller.signal});

    const json = query('#addonSpreadObject-json');
    const status = query('#addonSpreadObject-status');
    const target = query('#addonSpreadObject-target');
    const time = query('#addonSpreadObject-time');
    const timeLabel = query('#addonSpreadObject-time-value');
    const min = query('#addonSpreadObject-min');
    const max = query('#addonSpreadObject-max');
    const range = query('#addonSpreadObject-range');
    const progress = query('#addonSpreadObject-progress');
    const opacity = query('#addonSpreadObject-opacity');
    const meshControls = query('#addonSpreadObject-mesh-controls');
    const play = query('#addonSpreadObject-start');
    const pause = query('#addonSpreadObject-stop');
    const legend = query('.addonSpreadObject-legend');
    const colorInputs = [...legend.querySelectorAll('[data-spread-color]')];
    const colors = () => colorInputs.map(input => input.value);
    let morphTimer;

    function stopProgress() {
        clearInterval(morphTimer);
        morphTimer = undefined;
    }

    function configureRange(entry) {
        let minValue = entry.minGridHeight ?? Infinity;
        let maxValue = entry.maxGridHeight ?? -Infinity;
        if (!Number.isFinite(minValue) || !Number.isFinite(maxValue) || minValue > maxValue) {
            minValue = Infinity;
            maxValue = -Infinity;
            for (const value of entry.grid) {
                minValue = Math.min(minValue, value);
                maxValue = Math.max(maxValue, value);
            }
        }
        for (const input of [min, max]) {
            input.min = String(minValue);
            input.max = String(maxValue);
        }
        min.value = String(minValue);
        max.value = String(maxValue);
        range.value = min.value + ' – ' + max.value;
        progress.value = '대기 중';
    }

    function setTargets(data) {
        target.replaceChildren(new Option('모든 데이터', ''));
        data.forEach((entry, index) => {
            target.add(new Option((index + 1) + '번 · ' + entry.time + '초', String(index)));
        });
    }

    function create(data, mode) {
        stopProgress();
        example.createParticles(data, mode, colors());
        setTargets(data);
        configureRange(data[0]);
        time.max = String(data.at(-1).time);
        time.value = '0';
        time.disabled = Number(time.max) === 0;
        timeLabel.value = '0초';
        play.disabled = false;
        pause.disabled = false;
        status.textContent = (mode === 'spread' ? '확산 모드' : '격자 모드') + ' · ' + data.length + '개 데이터 생성';
    }

    listen(query('#addonSpreadObject-create'), 'click', () => {
        const data = [example.sample];
        create(data, query('input[name="addonSpreadObject-mode"]:checked').value);
        json.value = JSON.stringify(data);
    });

    listen(query('#addonSpreadObject-apply-json'), 'click', () => {
        let data;
        try {
            data = readGridData(json.value);
        } catch (error) {
            status.textContent = error instanceof SyntaxError ? '올바른 JSON 배열을 입력하세요.' : error.message;
            return;
        }
        create(data, query('input[name="addonSpreadObject-json-mode"]:checked').value);
    });

    listen(play, 'click', () => {
        example.start();
        status.textContent = '확산 재생 중';
    });
    listen(pause, 'click', () => {
        example.stop();
        status.textContent = '확산 정지';
    });
    listen(time, 'input', () => {
        example.setTime(time.valueAsNumber);
        timeLabel.value = time.value + '초';
    });

    listen(query('#addonSpreadObject-grid'), 'change', event => example.setGrid(event.target.checked));
    listen(query('#addonSpreadObject-arrows'), 'change', event => example.setArrows(event.target.checked));
    listen(query('#addonSpreadObject-boxes'), 'change', event => example.setBoxes(event.target.checked));
    listen(target, 'change', () => example.setTarget(target.value));
    listen(query('#addonSpreadObject-mesh'), 'change', event => {
        example.setMesh(event.target.checked);
        meshControls.hidden = !event.target.checked;
        if (!event.target.checked) stopProgress();
    });
    for (const input of colorInputs) {
        listen(input, 'input', () => {
            const stops = colors().map((color, index) => {
                const center = (index + .5) * 100 / colorInputs.length;
                return color + ' ' + center + '%';
            });
            legend.style.setProperty('--spread-legend-stops', stops.join(', '));
        });
        listen(input, 'change', () => example.setLegend(colors()));
    }

    listen(opacity, 'input', () => {
        example.setOpacity(opacity.valueAsNumber);
        query('#addonSpreadObject-opacity-value').value = opacity.value;
    });

    for (const input of [min, max]) {
        listen(input, 'input', () => {
            if (min.valueAsNumber > max.valueAsNumber) input.value = (input === min ? max : min).value;
            stopProgress();
            example.setMorphRange(min.valueAsNumber, max.valueAsNumber);
            range.value = min.value + ' – ' + max.value;
            progress.value = '범위 적용';
        });
    }

    listen(query('#addonSpreadObject-morph-start'), 'click', () => {
        stopProgress();
        const start = min.valueAsNumber;
        const end = max.valueAsNumber;
        const startedAt = performance.now();
        example.startMorph(MORPH_DURATION, start, end);
        progress.value = String(start);
        morphTimer = setInterval(() => {
            const fraction = Math.min(1, (performance.now() - startedAt) / (MORPH_DURATION * 1000));
            progress.value = (start + fraction * (end - start)).toFixed(1);
            if (fraction === 1) stopProgress();
        }, 100);
    });
    listen(query('#addonSpreadObject-morph-stop'), 'click', () => {
        stopProgress();
        example.stopMorph();
    });
    listen(query('#addonSpreadObject-morph-reset'), 'click', () => {
        stopProgress();
        example.resetMorph();
        progress.value = '초기화';
    });

    const overlayTemplate = query('#addonSpreadObject-selection-template');
    example.onSelection(info => {
        const element = overlayTemplate.content.firstElementChild.cloneNode(true);
        element.querySelector('[data-selection-key]').textContent = info.key;
        element.querySelector('[data-selection-min]').textContent = String(info.min);
        element.querySelector('[data-selection-max]').textContent = String(info.max);
        element.querySelector('[data-selection-value]').textContent = info.value.toFixed(2);
        element.querySelector('[data-selection-position]').textContent =
            [info.position.x.toFixed(5), info.position.y.toFixed(5), info.position.z.toFixed(1)].join(', ');
        element.querySelector('button').addEventListener('click', event => {
            event.stopPropagation();
            example.clearSelection();
        }, {once: true});
        example.showSelectionOverlay(element, info.position);
    });

    configureRange(example.sample);
    setTargets([example.sample]);
    example.setLegend(colors());
    return () => {
        controller.abort();
        stopProgress();
        example.onSelection(undefined);
    };
}
