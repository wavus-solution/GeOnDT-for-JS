/** 고도제한 분석의 조작과 실제 API 사용 흐름을 연결하는 도움말입니다. */
export const apiHelp = {
    'heightLimit.draw': {
        title: '영역 그리기 · UAnalyArea',
        description: 'UAnalyArea로 다각형을 입력합니다. 세 지점 이상 클릭하고 더블클릭하면 measureend 이벤트에서 getFeatureResult()의 좌표를 읽어 분석 영역을 준비합니다. 이 단계에서는 고도제한 필터를 만들지 않습니다. 제한 고도를 입력한 뒤 분석 적용을 누르세요. 기존에 적용한 영역은 유지합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'heightLimit.draw-setup'},
        code: 'draw.active();'
    },
    'heightLimit.cancel': {
        title: '입력 취소 · UAnalyArea.deactive() / clear()',
        description: '전용 UAnalyArea의 입력을 중단하고 아직 적용하지 않은 도형을 지웁니다. 고도 수정 중에는 수정 적용 전의 입력 모드만 종료하며 setHeight()나 find()를 호출하지 않습니다. 이미 적용한 고도제한 필터와 결과·POI는 유지합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'heightLimit.cancel'}
    },
    'heightLimit.create': {
        title: '분석 적용 · UAnalyHeightLimit.addFilter()',
        description: '그린 다각형과 제한 고도, 대상 건물 레이어로 새 필터를 만듭니다. addFilter()는 생성 시 바로 검색하므로 반환한 필터의 result를 먼저 읽고, 이후 change 이벤트로 추가 로드 모델의 결과를 갱신합니다. 이 예제는 두께 0의 기준 평면을 사용하며 기존 영역은 유지합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'heightLimit.filter'}
    },
    'heightLimit.edit': {
        title: '고도 수정 · UHeightFilter.setHeight() / find()',
        description: '수정 버튼은 기존 고도를 입력창에 가져오며, 수정 적용을 눌러야 반영합니다. 같은 필터에 setHeight()를 적용하면 SDK가 월드 행렬까지 즉시 갱신합니다. 이어서 find()로 재검색합니다. setHeight()만으로는 결과가 다시 계산되지 않습니다. 필터 생성 시 bindPoiUpdates()로 change 리스너를 미리 등록합니다. 수정 시 이전 POI를 제거한 뒤 find()의 초과 건물별 change 이벤트에서 updatePoi() → app.addPOI()로 POI를 다시 만듭니다. 아래 실제 구현에서 재검색·리스너 등록·POI 추가 함수를 함께 확인할 수 있습니다. 초과 건물이 없으면 추가하지 않으며, 실패하면 이전 고도로 복원을 시도합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'heightLimit.edit'}
    },
    'heightLimit.results': {
        title: '초과 결과 · UHeightFilter.result',
        description: '초과 객체 수는 필터가 반환한 모델 객체 수입니다. 최대 초과 높이는 groundHeight + meshHeight - filterHeight로 계산합니다. POI에는 지면 기준 초과 시작 높이와 초과 높이를 표시합니다. 결과가 0건이면 건물 로드 상태도 확인하세요. 같은 객체가 겹친 영역에 있으면 각 영역에서 따로 집계합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'heightLimit.results'}
    },
    'heightLimit.remove': {
        title: '영역 삭제 · UAnalyHeightLimit.removeFilter()',
        description: '선택한 영역의 필터와 POI만 지우고 다른 영역은 유지합니다. removeFilter()가 결과·필터 이벤트·내부 선택기·표시 메시의 자원을 함께 정리합니다. 삭제한 필터는 재사용할 수 없습니다. 예제는 별도로 만든 POI와 화면의 기록만 정리합니다. 원본 건물과 공유 텍스처는 유지됩니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'heightLimit.remove'}
    },
    'heightLimit.reset': {
        title: '초기화 · 예제가 만든 필터 정리',
        description: '그리기·수정 입력을 취소하고 이 예제가 만든 모든 필터와 POI를 제거합니다. 입력 고도는 100m로 되돌립니다. 공통 분석 객체의 다른 필터와 지도·지형·건물 레이어는 유지하며 removeFilterAll()로 전체 필터를 지우지 않습니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'heightLimit.reset'}
    },
    'heightLimit.model': {
        title: '분석 대상 · U3dModelWFSLayer / UAnalyHeightLimit.active()',
        description: 'WFS 건물을 층수와 층당 3m 높이로 표시하고, height-limit-buildings 레이어를 분석 대상으로 사용합니다. 레이어 준비 후 표시하며 분석의 active()로 추가 모델 로드를 감시합니다. 건물이 안 보이거나 결과가 0건이면 확대 수준과 데이터 서버 연결 상태를 확인하세요.',
        mode: 'source',
        source: {sourceId: 'main', token: 'heightLimit.model'}
    }
};
