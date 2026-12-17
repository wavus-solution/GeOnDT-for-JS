/** 평균 높이 분석 조작과 실제 API 호출 흐름을 연결하는 도움말입니다. */
export const apiHelp = {
    'averageHeight.active': {
        title: '분석 실행·종료 · UAnalyAverageHeight.active() / deactive()',
        description: '켜면 현재 선택 방식을 지정하고 분석을 활성화한 뒤 select 이벤트를 등록합니다. 이 이벤트가 비동기·다각형 선택의 완료를 알립니다. 끄면 예제의 선택 시작·완료 리스너를 해제하고 clear()·deactive()로 선택과 선택기를 정리한 뒤 일반 지도 조작으로 돌아갑니다. 목록과 평균값도 비우며 공통 지도·모델 레이어는 유지합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'averageHeight.selection'}
    },
    'averageHeight.single': {
        title: "클릭 선택 · UAnalyAverageHeight.setSelectType('single')",
        description: '건물을 클릭해 한 대상을 선택합니다. 이 예제는 선택기의 start 이벤트에서 이전 선택을 clearSelect()로 비우므로 Shift를 눌러도 대상을 누적하지 않습니다. 선택 완료는 분석의 select 이벤트에서 확인합니다. 선택 방식을 바꾸면 이전 목록과 평균값을 지웁니다. 고도 타일은 계산에서 제외하며 건물 등 3D Tiles 모델은 대상입니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'averageHeight.mode'}
    },
    'averageHeight.polygon': {
        title: "다각형 선택 · UAnalyAverageHeight.setSelectType('polygon')",
        description: '세 지점 이상을 클릭하고 더블클릭해 영역을 마칩니다. 분석의 select 이벤트로 선택이 완료된 뒤 목록을 갱신합니다. 클릭 모드의 이전 선택 교체 처리는 이 모드에 적용하지 않습니다. 선택 방식을 바꾸면 이전 목록과 평균값을 지우며, 새 선택 후 평균 높이 계산을 눌러야 합니다. 고도 타일은 제외합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'averageHeight.mode'}
    },
    'averageHeight.height': {
        title: '높이 단위 · getSelectedModelHeight() / vector3ToGeoGraphic()',
        description: 'SDK의 원본 높이는 모델의 수직 경계에 대한 월드 Z축 길이입니다. 예제는 각 선택 모델의 경계 중심에서 월드 Z축 한 단위의 미터 배율을 구해 높이에 곱합니다. 지면의 해발고도나 건축물대장상의 높이와 구분하세요. 병합 모델은 선택된 부모 메시 중심 위도의 배율을 내부 객체 높이에 적용한 근사값입니다. 선택이 없거나 변경되면 평균값은 —로 표시합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'averageHeight.meters'}
    },
    'averageHeight.items': {
        title: '선택 목록 · getSelected() / getSelectedModelHeight()',
        description: '확정된 선택 키별 높이 정보를 읽고 같은 식별값은 한 번만 집계합니다. 선택이 바뀌면 목록을 갱신하고 이전 평균을 지웁니다. 객체 번호를 펼치면 소속 레이어와 높이 기준을, 개발용 식별값을 펼치면 중복 판별에 쓰는 원본 값을 확인합니다. 식별값은 건물명·주소가 아니며 영구 식별을 보장하지 않습니다. 한 병합 메시에서 여러 객체의 높이가 나올 수 있습니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'averageHeight.meters'}
    },
    'averageHeight.calculate': {
        title: '평균 높이 계산 · 미터 환산값의 산술평균',
        description: '계산 직전에 현재 선택을 다시 읽어 객체별 높이를 미터로 환산하고, 높이 합계를 중복 제외 객체 수로 나눕니다. SDK의 getAverageHeight()는 월드 단위 결과이므로 이 예제에서는 직접 호출하지 않습니다. 선택이 없거나 분석이 종료돼 있으면 계산할 수 없습니다. 결과는 소수점 세 자리로 표시하며 새 선택에서는 다시 계산해야 합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'averageHeight.calculate'}
    },
    'averageHeight.clear': {
        title: '선택 초기화 · UAnalyAverageHeight.clear()',
        description: '선택 강조·도형·목록과 평균값을 지우고 현재 분석 실행 여부와 선택 방식은 유지합니다. 공통 지도·지형·건물 모델을 삭제하지 않습니다. 분석을 종료하려면 평균 높이 분석 실행을 끄세요.',
        mode: 'source',
        source: {sourceId: 'main', token: 'averageHeight.clear'}
    }
};
