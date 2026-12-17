/** 단면 분석 패널의 조작과 실제 구현을 연결하는 API 도움말입니다. */
export const apiHelp = {
    'section.mode-cross-section': {
        title: '횡단면 · UAnalySection',
        description: '다각형과 입력 높이를 기준으로 수평 단면 영역과 모델 목록을 확인합니다. 세 지점 이상 클릭하고 더블클릭한 뒤 높이를 입력하세요. 현재 구현은 이 값을 단면 표시 높이와 최소 모델 높이 조건에 함께 사용합니다. 선택은 모델의 평면 경계와 높이에 따른 근사 판정이며, 생성 당시 로드된 모델만 집계합니다. click 이벤트에서 영역 ID와 해당 결과가 모두 생성됐는지 확인해 완료를 판정합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'section.draw'},
        code: "analysis.setType('crossSection');\nanalysis.active();"
    },
    'section.mode-longitudinal': {
        title: '종단면 · UAnalySection',
        description: '방향과 윤곽을 지정해 수직 단면 영역과 관련 모델 후보를 확인합니다. 시작·끝 지점을 찍고 격자 위에 단면 윤곽을 그린 뒤 더블클릭하세요. 결과는 모델 경계에 따른 근사 판정이므로 지도에서 단면과 모델 위치를 함께 확인하세요. 생성한 영역과 모델 목록을 유지하며, 로드된 모델만 집계합니다. click 이벤트에서 영역 ID와 해당 결과가 모두 생성됐는지 확인해 완료를 판정합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'section.draw'},
        code: "analysis.setType('longitudinal');\nanalysis.active();"
    },
    'section.mode-cylinder': {
        title: '원통 · UAnalySection',
        description: '수평 반경과 높이 구간으로 원통 모양의 관심 영역과 모델 후보를 확인합니다. 시작점을 클릭하고 격자 위에서 반경·높이를 마우스로 정한 뒤 다시 클릭하세요. 모델 경계와 높이 구간을 사용하는 근사 선택이며, 생성 당시 로드된 모델을 대상으로 결과 목록을 만듭니다. click 이벤트에서 영역 ID와 해당 결과가 모두 생성됐는지 확인해 완료를 판정합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'section.draw'},
        code: "analysis.setType('cylinder');\nanalysis.active();"
    },
    'section.mode-circle': {
        title: '원반경 · UAnalySection',
        description: '중심과 반경으로 주변 모델을 선택하고 원형 영역과 모델 목록을 확인합니다. 중심을 클릭하고 마우스로 반경을 정한 뒤 다시 클릭하세요. 원통처럼 별도 높이 구간을 지정하지 않으며, 모델의 평면 경계가 원형 범위와 겹치는지 기준으로 근사 선택합니다. 생성 당시 로드된 모델만 집계합니다. click 이벤트에서 영역 ID와 해당 결과가 모두 생성됐는지 확인해 완료를 판정합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'section.draw'},
        code: "analysis.setType('circle');\nanalysis.active();"
    },
    'section.cancel': {
        title: '그리기 취소 · U3dApp.removeAnalysis()',
        description: '이 예제는 영역마다 별도의 분석 객체를 등록합니다. 그리기 취소는 현재 미완성 객체만 removeAnalysis()로 제거해 미완성 도형과 격자를 정리합니다. 이미 완성한 영역과 결과 목록은 유지합니다. removeAnalysis()는 지정한 분석의 결과까지 제거하며, 완료 후 입력만 종료할 때는 deactive()를 사용합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'section.cancel'}
    },
    'section.results': {
        title: 'UAnalySection.getFilteredObject() · removeFilter()',
        description: '완료 영역의 getFilteredObject()[id]에서 유형·높이·모델 목록을 읽어 객체 번호와 소속 레이어를 표시합니다. URL 정보·메시 UUID는 개발용 정보를 펼쳐 확인합니다. 생성 당시 로드된 모델만 집계하며, 개별 삭제는 removeFilter(id)와 분석 등록 해제로 처리합니다. 그리는 동안은 삭제할 수 없습니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'section.remove'}
    },
    'section.reset': {
        title: 'U3dAPP.removeAnalysis()',
        description: '진행 중인 입력을 취소한 뒤 예제가 소유한 완료 영역과 결과를 모두 지웁니다. 공통 지도와 데이터 레이어, 다른 기능의 분석은 유지합니다.',
        mode: 'source',
        source: {sourceId: 'main', token: 'section.reset'}
    },
    'section.layers': {
        title: 'U3dAPP.create3DFModelLayer() · U3dModelWFSLayer',
        description: '부산 U3F 건물 또는 전국 건물·부산 지하시설물 WFS 레이어를 처음 선택할 때 생성합니다. 준비가 끝나면 showLayer()로 마지막 표시 요청을 적용합니다. 데이터가 표시된 뒤 새 영역을 그려 분석하세요.',
        mode: 'source',
        source: {sourceId: 'main', token: 'section.layers'}
    },
    'section.underground': {
        title: 'U3dAPP.setUnderGroundMode()',
        description: '지하시설물을 관찰하기 위한 지하 보기를 전환합니다. 변경할 때 진행 중인 입력은 취소하며, 종료 시 예제를 열기 전의 지하 보기 상태로 복원합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'section.underground'},
        /**
         * 현재 지하 보기 상태를 코드로 표시합니다.
         *
         * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
         * @param {{readState: function(): {underground: boolean}}} example 예제 상태 조회
         * @returns {string} 현재 상태의 API 코드
         */
        getCode(context, example) {
            return 'app.setUnderGroundMode(' + example.readState().underground + ');';
        }
    },
    'section.opacity-image': {
        title: 'U3dAPP.setEnableOpacityImageLayers() · setOpacityImageLayers()',
        description: '영상 레이어의 전역 투명도 사용 여부와 불투명도를 설정합니다. 값은 0부터 1까지이며 0은 완전 투명, 1은 불투명입니다. 종료 시 이전 설정을 복원합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'section.opacity'},
        /**
         * 현재 영상 투명도 설정을 코드로 표시합니다.
         *
         * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
         * @param {{readState: function(): {opacity: {image: {enabled: boolean, value: number}}}}} example 예제 상태 조회
         * @returns {string} 현재 상태의 API 코드
         */
        getCode(context, example) {
            const {enabled, value} = example.readState().opacity.image;
            return 'app.setEnableOpacityImageLayers(' + enabled + ');\napp.setOpacityImageLayers(' + value + ');';
        }
    },
    'section.opacity-model': {
        title: 'U3dAPP.setEnableOpacityModelLayers() · setOpacityModelLayers()',
        description: '모델 레이어의 전역 투명도 사용 여부와 불투명도를 설정합니다. useGlobalOpacity를 사용하는 모델에 적용하며 값은 0부터 1까지입니다. 종료 시 이전 설정을 복원합니다.',
        mode: 'hybrid',
        source: {sourceId: 'main', token: 'section.opacity'},
        /**
         * 현재 모델 투명도 설정을 코드로 표시합니다.
         *
         * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
         * @param {{readState: function(): {opacity: {model: {enabled: boolean, value: number}}}}} example 예제 상태 조회
         * @returns {string} 현재 상태의 API 코드
         */
        getCode(context, example) {
            const {enabled, value} = example.readState().opacity.model;
            return 'app.setEnableOpacityModelLayers(' + enabled + ');\napp.setOpacityModelLayers(' + value + ');';
        }
    }
};
