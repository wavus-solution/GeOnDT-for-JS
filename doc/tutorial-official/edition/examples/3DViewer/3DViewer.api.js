/** 파일 미리보기의 실제 실행 코드와 API 도움말을 연결합니다. */
export const apiHelp = Object.freeze({
    'viewer.import': {title: '파일·폴더 분석', description: '상대 경로와 보조 파일을 유지하여 공통 분석기로 생성 후보를 찾습니다. 선택 파일은 서버로 업로드하지 않습니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.import'}},
    'viewer.create': {title: '포맷별 레이어 생성', description: '원본 좌표와 크기를 보존하는 생성 정의를 만들고 통합예제와 같은 공통 생성 경로를 실행합니다.', getCode(context, example){return example.getState().code;}},
    'viewer.display': {title: '레이어 표시와 범위 이동', description: '상단 목록에서 선택한 미리보기만 표시하고 중심으로 이동합니다. 이전 자료는 자원을 유지한 채 숨기며 전체 보기는 현재 표시 중인 결과의 유효한 경계를 사용합니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.display'}},
    'viewer.camera': {title: '지도 카메라 조작', description: 'SDK MapControl로 지도·실내·1인칭 조작을 전환하고 휠 감도를 조절합니다. 지도와 실내에서는 모델 중심을 자동 회전할 수 있습니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.camera'}},
    'viewer.dispose': {title: '파일 자원과 레이어 해제', description: '미리보기 소유자가 레이어·진행 요청·로컬 파일 세션을 함께 정리합니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.dispose'}},
    'viewer.inspection': {title: '현재 데이터의 형상과 파일 정보', description: '로드된 레이어에서 실제 메시·정점·삼각형·경계와 선택 파일을 읽습니다. 타일 데이터 통계는 현재 로드된 범위의 값입니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.inspection'}},
    'viewer.meshes': {title: '메시별 가시화 제어', description: '실제 계층을 따라 메시를 선택하고 ObjectBarrier BOUNCE 강조와 표시·불투명도·와이어프레임·범위 이동을 적용합니다. 재질 사본은 선택한 메시만 사용합니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.inspect'}},
    'viewer.geometry': {title: 'Geometry 속성과 실제 위치', description: 'attribute와 index를 32행씩 조회하고 행 번호·범위 탐색으로 이동합니다. 모델을 클릭하면 현재 파일에서 해당 메시와 속성 행을 찾아 정점과 면 번호를 고정합니다. 포인트는 실제 깊이에서 가려지며 normal은 단위 방향 화살표로 표시합니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.inspect'}},
    'viewer.materials': {title: '재질과 텍스처 맵 확인', description: 'Material 탭에서 모델 표면을 클릭하면 해당 면의 재질을 선택하고 텍스처 이미지의 U/V 위치와 클릭한 표면을 함께 표시합니다. 재질별 가시화와 사용 객체 강조를 제공합니다. 텍스처를 누른 채 움직이면 이미지 왼쪽 위 기준 U/V와 대응 위치가 갱신되고 놓으면 표면 파동으로 고정합니다. 이미지 UV는 채널·변환·반복·알파 마스크를 반영하고 같은 텍스처를 쓰는 메시들에 최대 64개 위치를 표시합니다. 편집은 소유 재질 사본에 적용합니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.inspect'}},
    'viewer.animation': {title: '포함된 애니메이션 재생', description: 'GLB·glTF·FBX·DAE에 애니메이션 탭을 제공합니다. 파일에 포함된 클립과 SDK 갱신 경로를 확인하여 재생·정지·탐색·배속을 적용하며, 클립이 없거나 다른 관리자가 소유하면 그 사유를 표시합니다.', mode: 'source', source: {sourceId: 'main', token: 'viewer.inspect'}}
});
