/** 고도·심도 측정의 조작과 실제 API 사용 코드를 연결합니다. */
export const apiHelp = {
    'depth.draw': {title: '클릭 측정 · UAnalyDepth.active()', description: 'UAnalyDepth.active()로 클릭 측정을 시작합니다.', mode: 'source', source: {sourceId: 'main', token: 'depth.start'}},
    'depth.coordinates': {title: '좌표 측정 · getResultFromCoordinate()', description: '두 위경도 지점의 높이를 m로 입력합니다. 여섯 값은 모두 필수이며 경도는 -180~180, 위도는 -90 초과~90 미만입니다. 좌표를 검증한 뒤 새 측정을 추가합니다. 모델 전용 대상으로 설정했다면 해당 모델도 준비되어야 합니다.', mode: 'source', source: {sourceId: 'main', token: 'depth.coordinates'}},
    'depth.target': {title: '클릭 대상 · setIntersectTarget()', description: '기본 대상은 지형과 표시 모델입니다. 부산 U3F 또는 지하시설 WFS를 고르면 표시 중이고 준비된 해당 레이어의 장면만 교차 검사합니다. 모델 패널에서 가시성을 변경하면 현재 측정에도 반영합니다.', mode: 'source', source: {sourceId: 'main', token: 'depth.target'}},
    'depth.type': {
        title: '가이드라인 · setType()', description: '확장형은 지형 고도와 높이 차를 포함하고, 기본형은 지점 사이를 측정합니다.',
        mode: 'hybrid', source: {sourceId: 'main', token: 'depth.type'},
        /**
         * 현재 가이드라인 유형의 API 호출을 표시합니다.
         *
         * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
         * @param {{readState: function(): {mode: string}}} example 예제 상태
         * @returns {string} 선택 유형에 맞는 API 코드
         */
        getCode(context, example) {return "analysis.setType('" + example.readState().mode + "');";}
    },
    'depth.labels': {
        title: '라벨 · setLabelVisibility()', description: '지형 고도·지형과의 높이 차·지점 고도·구간 거리 순서로 라벨 표시 여부를 지정합니다.',
        mode: 'hybrid', source: {sourceId: 'main', token: 'depth.labels'},
        /**
         * 현재 체크한 라벨 표시값의 API 호출을 표시합니다.
         *
         * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
         * @param {{readState: function(): {labels: Array<boolean>}}} example 예제 상태
         * @returns {string} 네 가지 라벨 표시값을 반영한 API 코드
         */
        getCode(context, example) {return 'analysis.setLabelVisibility([' + example.readState().labels.join(', ') + ']);';}
    },
    'depth.layers': {title: '모델 · 부산 U3F와 지하시설 WFS', description: '부산 U3F 건물과 네 종류의 WFS 지하시설을 생성합니다. 체크하면 표시하고 해제하면 숨깁니다. 확대 수준 17 이상에서 현재 지도 범위의 데이터를 요청하며 외부 서버 연결이 필요합니다.', mode: 'source', source: {sourceId: 'main', token: 'depth.layers'}},
    'depth.opacity': {title: '불투명도 · 영상과 모델', description: '불투명도 적용 체크가 켜진 대상만 슬라이더 값을 사용합니다. 0은 투명, 1은 불투명합니다. 지하 보기를 켜고 영상 불투명도를 낮추면 지하 시설을 관찰하기 쉽습니다.', mode: 'source', source: {sourceId: 'main', token: 'depth.opacity'}},
    'depth.remove': {title: '측정 삭제 · removeAnalysis()', description: '선택한 측정의 전용 분석과 표시 자원만 제거합니다. 전체 지우기는 진행 중 입력과 완료한 예제 결과를 정리하며 모델·배경지도와 다른 기능의 분석은 유지합니다.', mode: 'dynamic', code: 'app.removeAnalysis(analysis.name);'}
};
