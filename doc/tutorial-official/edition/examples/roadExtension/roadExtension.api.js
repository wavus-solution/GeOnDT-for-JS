/** 도로 패널에서 선택한 기능을 실제 실행 코드와 연결합니다. */
export const apiHelp = {
    'road.join': {
        title: '도로 연결 · getAbsorption()',
        description: '두 도로의 순서에 맞춰 편도 2차로의 시작점과 편도 1차로의 끝점을 지정합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.join'}
    },
    'road.cross': {
        title: '여의도역 사거리 · load()',
        description: '기본 예시입니다. 여의도역 일대의 도로 29개와 자동 연결부 3개를 JSON에서 불러옵니다. 직접 그린 도로는 예시를 교체해도 유지됩니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.cross'}
    },
    'road.signal': {
        title: '차량 신호등 · setSignal()',
        description: '선택한 신호등에 문자열 하나를 전달합니다. 점등 조합은 예제 GLB의 모프 타깃에 정의되어 있습니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.signal'}
    },
    'road.cycle': {
        title: '자동 신호 주기',
        description: '교차로마다 직진과 좌회전을 나누어 순환합니다. 예제의 SECONDS에서 표시 시간을 조절할 수 있습니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.cycle'}
    },
    'road.tee': {
        title: 'T자 교차로 · setRoad()',
        description: '편도 2차로인 세로 도로를 같은 폭의 가로 도로 중심에서 끝냅니다. 비신호 교차로(주도로 우선)에서는 가로 도로가 주도로입니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.tee'}
    },
    'road.info': {
        title: '선택 모드 · getRoadInfo()',
        description: '왼쪽 정보 창에서 차로 수, 폭, 색상, 연결 정보를 확인하세요. 교차하는 도로는 실제 적용 방식에 따라 신호와 비신호로 나뉩니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.info'}
    },
    'road.edit': {
        title: '선택 도로 편집 · setLanes()',
        description: '선택한 도로의 차로 수와 폭, 노면 색상, 차선 두께, 교차로 방식을 바꿉니다. 개별 두께와 교차로 방식에 null을 전달하면 해당 지정을 해제합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.edit'}
    },
    'road.remove': {
        title: '선택 도로 삭제 · removeRoad()',
        description: '삭제 확인을 누르면 선택한 도로와 그 양 끝에 붙은 연결부만 삭제합니다. 옆 도로의 열린 끝과 교차 영역은 다시 계산합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.remove'}
    },
    'road.export': {
        title: 'JSON 저장 · save()',
        description: '현재 예시와 직접 그린 도로, 연결부, 도로별 노면 색상과 차선 두께, 교차로 설정을 roads.json 파일로 저장합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.export'}
    },
    'road.import': {
        title: 'JSON 불러오기 · load()',
        description: '저장한 도로망으로 현재 장면을 교체합니다. 예시 구분이 없는 파일은 모든 도로를 직접 그린 도로처럼 유지합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.import'}
    },
    'road.intersectionMode': {
        title: '교차로 기본 방식 · setIntersectionMode()',
        description: '두 도로 모두 개별 지정이 없으면 이 기본값을 따릅니다. 신호 방식은 모든 진입 방향에, 비신호 방식은 부도로 진입부에만 정지선을 표시합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'road.intersectionMode'},
        getCode(context, example) {
            return `analysis.setIntersectionMode('${example.getIntersectionMode()}');`;
        }
    },
    'road.draw': {
        title: '직접 그리기 · addRoad()',
        description: '현재 예시를 유지한 채 도로를 추가합니다. 한 도로 안에서는 점을 20 m 이상 띄우고 마지막 점을 더블클릭하세요. 예시를 바꿔도 직접 그린 도로는 남습니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'road.draw'},
        getCode(context, example) {
            if (example.state.drawing) return 'analysis.removeEventListener();';
            return `analysis.addRoad(${example.state.lanes}, ${example.state.width});`;
        }
    },
    'road.width': {
        title: '차로 하나의 폭 · setWidth()',
        description: '그리기 대기 중에는 다음 도로의 폭을 정합니다. 그리기를 종료하면 마지막으로 그린 도로의 폭을 바꿉니다. 예시만 있으면 예시 도로의 폭을 함께 바꿉니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.width'}
    },
    'road.lineWidth': {
        title: '차선 두께 · setLineWidthScale()',
        description: '전체 설정을 따르는 도로와 새로 그리는 도로에 적용됩니다. 개별 두께를 지정한 도로는 해당 배율을 유지합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'road.lineWidth'},
        getCode(context, example) {
            return `analysis.setLineWidthScale(${example.getLineWidthScale()});`;
        }
    },
    'road.reset': {
        title: '도로 초기화 · clearRoad()',
        description: '예시와 직접 그리거나 불러온 도로를 모두 지우고 설정을 기본값으로 되돌립니다. 빈 지도에서 바로 그리거나 예시를 다시 선택할 수 있습니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'road.reset'}
    }
};
