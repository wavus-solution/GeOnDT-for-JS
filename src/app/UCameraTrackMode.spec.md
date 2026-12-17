# UCameraTrackMode 명세

> 상태: 구현 관찰 초안

## 1. 개요

편집 장면에서 사용자가 그린 트랙을 카메라 이동 경로로 사용한다. 앱의 카메라 트랙 모드 활성화가 트랙 카메라와 편집 UI를 함께 생성하며, 점 추가·이동·삭제와 경로 재생 미리보기를 한 제어기가 관리한다. 메인 카메라와 촬영 카메라를 구분하고 미리보기 종료 시 편집 시점을 복원한다.

## 2. 요구사항과 품질 기준

```spec
모드가 꺼진 상태에서 app.setCameraTrackMode() 또는 app.setCameraTrackMode(true)를 호출하면 현재 카메라 투영을 보존한 별도 촬영 카메라와 빈 트랙 편집 UI를 만든다.
촬영 UI는 앱 영역에 맞춰 표시되며 기존 사용자 설정 UI보다 앞에 나타난다.
장면에서 트랙 점을 추가하고 선택·이동·삭제하며 부드러운 곡선 또는 직선 경로를 미리보기로 확인할 수 있어야 한다.
그리기 도구에서 장면을 클릭하면 트랙 끝에 점을 추가한다. 드래그는 화면 이동으로 처리하고 점을 추가하지 않으며 휠은 기존 카메라 컨트롤로 확대·축소한다. 패널의 주 도구 버튼은 트랙 그리기와 포인트 편집으로 구성한다.
중간 점 삽입 도구는 트랙 선을 한 번 클릭하여 해당 제어점 구간 안의 경로 위치에 점을 넣고 새 점을 선택한 edit 도구로 돌아간다. 추가 높이는 적용하지 않으며 기존 구체를 맞히거나 구간 끝점과 겹치는 입력은 거부한다. Escape는 삽입을 취소하여 edit 도구로 돌아간다.
삽입 위치는 실제 호 길이·CatmullRom 매개변수와 원본 제어점 인덱스를 연결하여 정한다. 원근 투영을 보정하고 화면에 겹친 선 중 같은 화면 거리이면 앞쪽 구간을 사용한다.
Z 입력 오른쪽의 모두 적용 버튼은 선택한 점의 실제 Z 좌표를 다른 모든 트랙 점에 적용한다. 미리보기가 아니며 점이 두 개 이상이고 선택한 트랙 점이 있을 때 버튼을 활성화한다.
끝 점 추가·중간 삽입·트랙 좌표 변경·완료된 트랙 드래그·트랙 점 삭제·트랙 비우기는 최대 50개의 실행 취소 기록을 남긴다. 완료된 드래그와 실제 변경이 있는 Z 일괄 적용은 각각 한 건이며 취소·변경 없는 드래그는 기록하지 않는다. 진행 중인 트랙·시선 지점 드래그에서 실행 취소하면 그 드래그만 원래 좌표로 돌리고 이전 기록은 소비하지 않는다. 완료된 시선 편집은 기록하지 않는다.
트랙 비우기는 시선 키프레임도 제거한다. 실행 취소는 점·이벤트·시선 키프레임·진행률을 함께 복원한다. 같은 id로 새로 등록된 이벤트는 현재 값을 우선한다. 이벤트 data의 임의 참조와 앱 이벤트 구독을 보존하며 일반 이벤트 등록·수정·삭제, 개별 시선 편집, 전역 재생 기준과 기본값은 트랙 기록에 넣지 않는다.
미리보기 중에는 삽입과 실행 취소를 막는다. 불러오기 성공은 이전 트랙 기록을 비우고 실패는 기록을 유지하며 모드 해제 시 기록도 정리한다. Ctrl 또는 Meta+Z는 입력·텍스트 편집·조합문자 입력을 방해하지 않는 범위에서 실행 취소한다.
트랙 점은 외부 장면의 단일 UInstancedMesh에서 공유 구체 geometry·material로 표시하여 지형·건물과 깊이를 공유한다. 기본 청록과 밝은 선택 청록을 인스턴스 색상으로 구분하고 따뜻한 색의 시선 구체와 구별한다. 선·카메라 외형·기즈모는 기존 주석 장면을 유지한다.
트랙 점의 슬롯 id는 현재 점 배열과 같은 0부터의 연속 인덱스로 유지하고 삭제·추가·불러오기에 맞춰 활성 슬롯을 갱신한다. 처음 점을 그릴 때 첫 점의 화면 구도로 기본 반경 0.25~12를 정하고 줌·점 이동에서는 유지하며 트랙의 점을 모두 없애면 비운다. 불러올 때는 저장된 반경을 복원한다. 반경이 없는 파일은 현재 편집 카메라에 가장 가까운 트랙 점의 화면 구도로 반경을 구한다.
추가 높이 옆의 포인트 크기 입력으로 트랙 점과 시선 지점 구체의 표시 비율을 함께 조절한다. 기본값은 100%이고 10~200%의 정수를 허용한다. 트랙 점의 기본 반경과 기본값에서 바꾼 표시 비율을 JSON에 저장한다.
화면에서는 트랙 점과 시선 구체의 실제 교차 중 가장 가까운 표식을 선택하며 앞쪽 불투명 깊이 쓰기 표면에 가려진 표식은 무시한다. 패널의 트랙 점 선택은 유지하며 촬영 미리보기에서는 두 종류의 구체를 모두 숨긴다.
카메라는 기존 트랙을 따라 이동하며 기본 시선은 트랙 진행 방향을 따른다. 시선 지점 주변에서는 지정 월드 좌표 쪽으로 시선을 전환했다가 진행 방향으로 돌아온다. 시선 구간 안에서는 이동 중에도 지정 월드 좌표를 계속 바라본다.
재생과 역재생 버튼은 나란히 표시한다. 같은 방향 버튼은 재생과 일시정지를 전환하고, 반대 방향 버튼은 현재 위치에서 진행 방향을 바꾼다. 시작점에서 역재생하면 끝점부터 재생한다. 역재생은 기존 이동 시간표를 되짚어 구간 속도·정차·시선을 적용하며 반복이 켜져 있으면 시작점 정차를 마친 뒤 끝점으로 이어간다.
재생 조작에 녹화 시작·중지 전환 버튼을 표시한다. 유효한 트랙을 녹화할 때는 3D 렌더 캔버스의 영상만 무음으로 캡처한다. 녹화 중지 버튼을 누르거나 비반복 재생이 진행 방향의 끝에 도달하면 영상을 자동으로 내려받는다. MP4를 우선 사용하고 브라우저에서 MP4 녹화를 시작할 수 없으면 WebM을 사용한다. 반복 재생은 녹화를 시작해도 기존 주기 경계에서 이어진다.
트랙 전체에 공통 위치·회전 오프셋을 설정할 수 있다. 기본 위치 기준은 카메라 로컬 축이며 +X는 오른쪽, +Y는 위쪽, +Z는 뒤쪽이다. 화면 앞으로 이동하려면 Z에 음수를 사용한다. 위치 기준을 월드 좌표로 바꾸면 샘플링한 위치에 월드 X·Y·Z 성분을 그대로 더한다.
카메라 로컬 위치 오프셋은 위치를 이동하기 전의 촬영 자세에 설정된 로컬 회전을 적용한 방향으로 월드 벡터를 구해 샘플링 위치에 더한다. 고정 시선과 시선 구간의 자세는 이동한 카메라 위치에서 계산한다. 시선 지점의 보정은 오프셋을 반영한 지점 위치에서 계산한다. 로컬 XYZ Euler 회전 오프셋(도)을 마지막에 합성한다. 같은 설정으로 재생하거나 탐색하면 같은 진행률에서 같은 자세가 되며 회전이 프레임마다 누적되지 않는다.
편집 패널 상단의 카메라 오프셋 영역은 기본으로 접혀 있으며 제목을 눌러 펼치거나 접을 수 있다. 미리보기 중에도 위치 기준과 오프셋의 여섯 성분을 지정할 수 있다. 오프셋 변경은 현재 진행률의 촬영 카메라와 미리보기를 즉시 갱신하며 트랙 점·거리·구간 일정·이벤트 위치는 보존한다. 각 성분의 기본값은 0이다.
트랙 지점 영역과 그 안의 지점 이벤트는 기본으로 펼쳐져 있으며 각 제목을 눌러 펼치거나 접을 수 있다. 트랙 지점 영역의 ‘진행률로 추가’ 탭은 시작과 종료 위치를 백분율로 입력하거나 현재 위치 사용으로 채운다. 슬라이더 탐색과 재생은 두 입력값을 바꾸지 않는다. ‘트랙 구간으로 추가’ 탭은 번호로 시작과 종료 포인트를 고르고, 시선 지정 시 각 포인트의 실제 경로 호 길이 진행률을 사용한다. 두 방식 모두 종료를 비우면 시작 지점에만 등록한다. 종료를 선택하면 시작보다 큰 진행률이어야 한다.
탭을 바꿔도 두 방식의 입력 초안을 유지한다. 시선 지점 추가, 등록 목록, 시선 전환 길이와 지점 이벤트는 탭 바깥의 공통 영역에 둔다. 탭 전환은 시선 전환 길이 또는 이벤트 편집 상태를 바꾸지 않는다. 같은 시작 진행률에 다시 지정하면 기존 키프레임을 교체한다. 목록에서 선택하면 저장한 위치를 진행률 입력에 복원하고 같은 진행률에 트랙 포인트가 있으면 포인트 선택에도 반영한다. 시작 위치로 이동해 공유 XYZ 기즈모로 대상을 편집하고 목록에서 삭제할 수 있다.
트랙 위치 슬라이더 위에는 재생 시간과 슬라이더의 0.1% 단위 진행률을 나란히 표시한다.
트랙 포인트 영역과 그 안의 선택 포인트 설정은 기본으로 펼쳐져 있다. 트랙 포인트 제목에는 포인트 개수를 표시하며 제목을 눌러 편집 버튼, 목록, 좌표, 추가 높이, 포인트 크기와 선택 포인트 설정을 함께 펼치거나 접을 수 있다. 트랙 포인트 이동은 선택한 트랙 점을 편집 지도 화면 가운데에 놓고, 각도가 고정되지 않은 지도에서는 현재 방위각에 맞춰 실제 100m 상공에서 수직 기준 20도로 비스듬히 내려다본다. 지도 컨트롤의 각도 고정을 적용하며 공통 위치값과 촬영 진행률을 보존한다. 편집 화면에서 트랙 점을 선택하면 펼친 영역에서 이동과 삭제를 사용할 수 있다. Enter 또는 포인트 편집으로 그리기를 마친다.
시선 키프레임의 시작 진행률은 0 이상 1 이하의 유한수이며 서로 달라야 한다. 구간의 종료 진행률은 시작보다 크고 1 이하인 유한수여야 한다. 각 시선 좌표의 x·y·z는 유한수이다.
시선 전환 길이 슬라이더는 전체 트랙 호 길이에 대한 최대 전환 길이의 백분율을 지정한다. 슬라이더 아래 양끝에 5%와 30%를 표시하고 제목 옆에는 현재 값을 표시한다. 기본값은 10%이며 편집과 미리보기에서 1%씩 조절할 수 있다. 슬라이더를 움직이면 현재 진행률의 시선에 즉시 반영한다.
시선 지점의 전환 폭은 앞뒤 각각 설정한 시선 전환 길이 이내이며, 인접 시선 지점 사이에서는 각자 그 간격의 절반 이내로 제한한다. 앞뒤에 이웃이 없으면 해당 트랙 끝점까지의 거리 이내로 제한한다. 시선 구간은 시선 지점의 전환 폭에 영향을 주지 않는다. 시선 지점에서 정한 보정을 현재 경로 자세에 섞으며, 전환 폭 경계에 도달할수록 경로 자세로 부드럽게 돌아온다.
시선 구간은 시작과 종료 위치를 포함한다. 직접 전환 범위 밖에서 같은 위치를 포함하는 시선 구간이 여럿이면 시작 진행률이 가장 큰 구간을 우선한다. 카메라 자세는 재생 방향과 탐색 방식에 관계없이 같은 진행률에서 같아야 한다.
연달아 적용되는 두 시선 구간이 맞닿거나 빈 간격이 전체 트랙 호 길이의 10%와 설정한 전환 길이 중 작은 값 이내이면 두 대상을 직접 연결한다. 겹치는 구간 사이에서 적용 대상이 바뀌는 경계도 직접 연결한다. 직접 전환은 설정한 길이 이내이며, 각 인접 구간에서 사용하는 길이는 해당 대상이 적용되는 범위의 절반 이내이다. 직접 전환의 양끝에서는 카메라가 이동하면서 바뀌는 가까운 목표의 자세를 반영해 전환 범위 밖의 이동 시선과 이어 준다. 그 밖의 구간 바깥에서는 지정 목표를 향하는 자세와 기본 자세 사이를 부드럽게 전환한다.
장면에서 시선 키프레임 지정은 편집 보조물을 제외한 장면 표면을 우선 사용하고 교차점이 없으면 트랙 그리기와 같은 편집 평면을 사용하며 새 점 추가 높이는 적용하지 않는다. 객체가 없는 장면에서도 지정할 수 있어야 한다.
시선 지점 지정과 점 드래그는 배타적이다. 시선 지점 지정을 시작하면 재생·미리보기를 끝내 편집 시점으로 복귀하며 트랙 점·진행률·재생 옵션은 유지한다. 취소·선택 실패는 기존 시선 지점을 유지한다.
목록에서 시선 키프레임을 선택하거나 눈 문양 3D 구체를 클릭해 편집 대상을 선택한다. 선택한 키프레임의 시선 좌표를 구체로 표시하며 기존 JSON에서 불러온 고정 시선도 장면 구체로 편집할 수 있다. 기존 트랙 점 이동용 월드 X·Y·Z 기즈모 하나를 공유하며 Z축으로 높이도 조절할 수 있어야 한다. 시선 지점 이동은 트랙 점·경로를 다시 구성하지 않고 시선 좌표·카메라 방향·UI만 갱신한다.
시선 구체는 외부 장면에 직접 넣어 지형·건물과 같은 깊이 버퍼로 불투명 깊이 검사·쓰기를 적용한다. 트랙·공유 기즈모는 기존 주석 장면에 둔다. 화면 클릭은 실제 구체 교차와 앞쪽 불투명 깊이 쓰기 표면의 가림을 검사한다. 가려진 시선 키프레임도 목록에서 선택할 수 있어야 한다.
구체는 지정·불러오기 시 화면 지름 약 28픽셀에 맞는 기본 월드 반경을 0.5~24로 제한해 정하고 이후 확대·축소와 이동에서는 기본 반경을 유지한다. SRGB 캔버스의 그라데이션·눈 문양을 구체의 XY 투영 UV로 입히며 메시 자세로 문양을 카메라 쪽으로 향하게 한다. 선택 시 앰버 색으로 구분한다.
시선 지점 이동의 포인터 취소·Escape·포커스 상실은 원래 좌표를 복원한다. 촬영 미리보기와 시선 지점 부재일 때는 구체를 숨기고 미리보기에서는 기즈모도 숨긴다. 소유 구체의 geometry·material·texture는 각각 해제한다.
고정 지점을 바라볼 때 기존 카메라 up을 유지하고 카메라와 지점이 일치하면 유효 경로의 진행률 자세를 사용한다. 적용할 시선 구간과 시선 지점이 없으면 기존 JSON에서 불러온 고정 시선을 적용할 수 있다.
기본 경로 자세는 트랙 진행률에 따라 코너 앞뒤의 카메라 회전을 부드럽게 연결한다. 경로 샘플링·실제 거리·이벤트 진행률은 기존 경로를 사용하며 재생·탐색·JSON 복원에서 같은 진행률은 같은 자세를 얻어야 한다.
직선 경로의 각 코너는 전체 월드 길이의 6%와 두 인접 구간 길이의 절반 중 최솟값을 주변 반경으로 사용하고 두 선분의 기존 up 기준 자세를 smoothstep·quaternion slerp로 연결한다. 그 밖의 위치는 현재 선분 방향을 사용한다.
CatmullRom 경로의 기본 시선은 현재 호 길이 위치의 접선을 따른다. 인접 제어 구간이 거의 같은 선을 되짚는 지점 주변이나 현재 접선을 구할 수 없는 위치에서 주변 네 접선 자세를 보간하여 회전을 완화한다. 방향 자세는 로컬 원점과 기존 카메라 up으로 계산하며 반복에서도 열린 경로의 두 끝을 연결해 새로운 코너를 만들지 않는다.
점 편집 도구에서 선택한 점에는 월드 X·Y·Z 이동 기즈모를 표시하며 Z축을 끌어 높이를 조절할 수 있어야 한다. 기즈모 이동은 트랙·선택 표시·좌표 UI에 즉시 반영한다.
점 편집 도구에서 트랙 점·시선 구체·기즈모 핸들을 드래그하면 해당 좌표를 이동한다. 빈 장면의 드래그와 휠은 기존 카메라 컨트롤로 화면을 이동하고 확대·축소한다. 점 또는 기즈모를 잡고 있는 동안에는 카메라 이동을 중단하고 드래그 완료나 취소 때 원래 컨트롤 활성값을 복원한다.
선택 점의 기존 수평 드래그를 보존하며 기즈모 드래그의 취소·포인터 취소·창 포커스 상실은 드래그 전 점 좌표를 복원한다. 그리기·화면 이동·촬영 미리보기 또는 선택 점 부재일 때는 기즈모를 숨긴다.
트랙 진행률에 등록한 이벤트 마커를 정방향 또는 역방향으로 통과할 때 앱 camera-track-event 알림을 발생시킨다. 한 프레임에 여러 마커를 지나면 재생 방향의 통과 순서로 알린다. 편집 UI에서 위치·id·JSON data를 추가·수정·삭제할 수 있어야 하며 실제 동작은 코드에서 기존 app.on('camera-track-event', callback)으로 연결한다. UI는 메타데이터만 다루며 함수 편집·실행은 제공하지 않는다.
이벤트 목록에서 기존 이벤트를 선택하면 해당 위치를 트랙 지점에 표시한다. 새 이벤트를 선택하면 이벤트 폼을 비우고 트랙 지점 위치를 유지한다.
이벤트 저장은 id·위치·JSON data 전체를 먼저 검증한다. 중복 id나 잘못된 값이면 기존 등록을 바꾸지 않고, 수정 성공은 같은 진행률에서의 원래 등록 순서를 보존한다. API로 추가·삭제한 이벤트도 UI에 반영한다.
기존 API가 저장한 JSON 비호환 data는 편집을 위해 조용히 버리지 않는다. 형식 변환 실패를 안내하고 사용자가 유효한 JSON으로 명시적으로 대체한 경우에만 저장한다.
재생 기준은 시간과 속도 중 선택한다. 새 트랙은 이동 속도 기준의 10 m/s로 시작한다. 속도 기준은 샘플링한 트랙의 실제 3차원 거리(m)를 따라 이동한다.
속도 기준은 경로를 편집해도 지정 기본 속도를 유지한다. 시간 기준의 지정 값은 기본 이동 시간이며 기본 속도는 실제 거리/기본 이동 시간이다. 구간 설정이 없으면 기존 재생을 유지하고, 구간 속도·정차가 있으면 가감속과 정차를 포함한 실제 전체 시간을 별도로 계산한다.
선택 포인트에서 다음 포인트까지의 속도를 기본값 또는 유한한 양수 m/s로 정하고, 포인트별 정차를 0 이상 유한한 초로 정한다. 0초는 정차 없음이며 마지막 점도 정차할 수 있다. 미리보기 중에는 두 설정을 바꿀 수 없다.
구간별 순항 속도를 상한으로 사용하고 정차 지점은 0속도, 나머지 경계는 인접 상한의 최솟값으로 연결한다. 가감속은 각 구간 거리의 25%와 1초 중 먼저 도달하는 범위에서 smoothstep 속도를 적분하며 경로 위치·이벤트 진행률·기존 카메라 회전 보간은 유지한다.
정차 중에는 진행률을 유지하고 재생 시간만 흐른다. 일시정지·재개와 유효 일정 교체는 같은 위치의 정차 경과를 보존하며 명시적 seek는 현재 재생 방향의 정차 도착 시각을 사용한다. 진행 방향의 마지막 정차를 마친 뒤 재생을 종료하거나 다음 회차로 넘어가며 정차 동안 같은 이벤트를 반복 발행하지 않는다.
중간 삽입은 나뉜 두 구간에 원래 속도 설정을 복제하고 새 점의 정차는 0으로 만든다. 점 삭제로 합친 구간은 삭제점 직전 구간의 설정을 기본값 null까지 그대로 유지한다. 점 추가·삭제·비우기와 구간 속도·정차 변경의 실행 취소는 해당 배열도 한 작업으로 복원하고 일정을 다시 계산한다.
트랙 진행률·이벤트 마커 위치의 기존 월드 호 길이 기준을 보존하고, 속도 재생은 실제 누적 거리와 그 진행률 사이의 보간으로 이동한다.
재생 중 속도·시간 기준을 바꿔도 현재 트랙 진행률·재생 주기·시작 이벤트 준비를 유지한다. 변경 시 재생 시각만 초기화하고 현재 프레임의 남은 통과 마커 알림을 유지하며 이후 이동에 새 기준을 적용한다.
트랙은 type=shooting-track·coordinateSystem=EPSG:3857이며 version 1~5를 불러온다. 시선 구간이 있거나 시선 전환 길이가 기본값과 다르면 positionOffsetSpace와 함께 version 5로 저장한다. 기본 시선 전환 길이를 사용하는 구간 없는 트랙에서 0이 아닌 로컬 위치 오프셋이나 값이 모두 0인 월드 위치 오프셋 설정이 있으면 positionOffsetSpace와 함께 version 4로 저장한다. 그 외에는 시선 지점 또는 0이 아닌 월드 위치·회전 오프셋이 있으면 version 3, 명시 구간 속도나 양수 정차가 있으면 version 2, 기본 설정이면 version 1을 사용한다. version 1의 구간 속도·정차 배열은 거부한다. version 2~5에서 생략한 구간은 기본 속도, 정차는 0으로 복원하며 명시한 배열만 내보낸다.
트랙은 점·활성 재생 기준의 지정 값·높이·곡선·반복·이벤트·시선 키프레임·선택적 고정 시선 trackingPoint를 보존하며 레코드와 이벤트 data를 깊게 복사한다. lookAtKeyframes의 각 레코드는 시작 progress와 유한 x·y·z의 target을 갖는다. version 5의 시선 구간에는 종료 endProgress도 저장한다. version 1·2의 구파일은 키프레임 없이 복원하며 콜백은 포함하지 않는다.
카메라 위치·회전 오프셋은 각각 positionOffset·rotationOffset의 유한 x·y·z 복사본으로 저장한다. 0이 아닌 성분이 있는 오프셋만 저장하며 생략한 오프셋은 각 성분을 0으로 복원한다. version 1·2의 오프셋 필드는 거부한다. version 3에 positionOffset이 있으면 월드 기준으로, 그보다 낮은 버전이나 위치 오프셋 필드가 없는 version 3은 로컬 기준으로 복원한다. positionOffsetSpace의 'local' 또는 'world'는 version 4·5에서 필수로 받는다.
불러오기는 전체 입력 검증과 새 곡선·실제 거리 표본·구간 재생 일정의 별도 준비를 먼저 끝내고 성공한 경우에만 점·옵션·이벤트를 교체한다. 길이·표본 좌표·미터 구간 거리·총 거리가 비유한수인 경로는 준비 단계에서 거부한다. 성공 후 정지·시작 위치·처음 주기·시작 이벤트 준비 상태로 돌아가며 앱 이벤트 구독은 유지한다.
JSON data의 getter·setter·toJSON을 실행하여 값을 변환하지 않으며 지원하는 평문 구조와 값만 깊게 복사한다. 순환 참조는 거부하고 동일 객체를 여러 위치에서 공유한 비순환 구조는 각 위치에 별도 복사한다. __proto__ 같은 키도 프로토타입 변경 없이 보존한다.
편집 UI에서 JSON 저장·파일 불러오기를 제공한다. 파일을 읽는 동안 새 파일을 선택하면 최신 요청만 적용하고 카메라 트랙 모드 해제 후 완료된 읽기는 적용하지 않는다. 읽기·검증 실패를 상태 안내로 표시하며 기존 트랙은 유지한다.
모드 비활성화와 앱 해제는 재생·입력 연결·DOM·트랙 렌더 자원을 남기지 않아야 한다.
```

## 3. 정규 자연어 수도코드

```spec
UCameraTrackModeViewCallbacks 타입 정의
    onAction: (action: string) -> void
        그리기·편집·중간 삽입·Z 좌표 일괄 적용·실행 취소·미리보기·정방향 재생·역재생·정지·종료 명령을 전달한다.
    onSeek: (progress: number) -> void
        0 이상 1 이하의 트랙 위치를 전달한다.
    onFocusTrackPoint: () -> void
        선택한 트랙 점을 타깃으로 하는 편집 지도 시점 이동을 요청한다.
    onOption: (name: string, value: number | boolean | string) -> void
        재생 시간·속도·추가 높이·포인트 표시 비율·반복·곡선 보간·시간 또는 속도 기준 설정을 전달한다.
    onOffsetChange: (kind: 'position' | 'rotation', axis: 'x' | 'y' | 'z', value: number) -> void
        선택 기준의 위치 성분 또는 카메라 회전의 로컬 각도(도)를 전달한다.
    onPositionOffsetSpaceChange: (space: 'local' | 'world') -> void
        카메라 위치 오프셋의 좌표 기준을 전달한다.
    onSelectPoint: (index: number) -> void
        목록에서 선택한 트랙 점의 인덱스를 전달한다.
    onPointChange: (axis: string, value: number) -> void
        선택한 점의 x·y·z 좌표 변경을 전달한다.
    onSegmentSpeed: (index: number, speed: number | null) -> void
        다음 점까지의 구간 속도를 m/s로 전달하며 null은 기본 속도이다.
    onPointStop: (index: number, seconds: number) -> void
        선택 점의 정차를 0 이상 초로 전달하며 0은 정차 해제이다.
    onExport: () -> U3dAppCameraTrack
        JSON 저장용 트랙 복사본을 반환하며 직렬화할 수 없으면 예외를 전달한다.
    onImport: (json: string) -> void
        파일의 JSON을 전체 검증한 뒤 트랙에 반영하며 실패는 예외로 전달한다.
    onSaveEvent: (originalId: string | null, options: U3dAppCameraTrackEventOptions) -> string
        null이면 새 이벤트를 등록하고 그 외에는 해당 이벤트를 원래 순서에서 수정한다. 검증 실패는 예외로 전달한다.
    onDeleteEvent: (id: string) -> boolean
        실제 등록을 삭제했는지 반환한다.
    onFormatEventData: (data: unknown) -> string
        undefined는 빈 문자열, JSON 호환 값은 들여쓴 JSON으로 반환하며 지원하지 않는 기존 값은 예외로 알린다.
    onPickLookAtKeyframe: (progress: number, endProgress?: number) -> void
        장면에서 시작 진행률과 선택적 종료 진행률에 저장할 시선 좌표를 선택하게 한다. 같은 시작 진행률의 지정을 다시 요청하면 선택을 취소한다.
    onEditLookAtKeyframe: (progress: number) -> void
        키프레임의 시작 진행률로 이동하고 시선 좌표를 공유 이동 기즈모로 편집한다.
    onDeleteLookAtKeyframe: (progress: number) -> void
        지정 진행률의 시선 키프레임을 삭제한다.

UCameraTrackModePath 타입 정의
    points: Array<Vector3>
    origin: Vector3
    local: Array<Vector3>
        origin을 뺀 표시 상대 좌표
    curve: CurvePath<Vector3> | CatmullRomCurve3 | null
    curvePointIndices: Array<number>
        보간에 사용한 점 순서와 원본 트랙 점 인덱스의 대응
    pointProgresses: Array<number>
        원본 점 순서별 호 길이 진행률이며 연속 중복 점은 같은 값
    length: number
        월드 좌표 단위 경로 길이
    distance: number
        높이 변화를 포함한 실제 미터 거리
    distanceSamples: Array<{progress: number, distance: number}>

UCameraTrackModeTrackImport 타입 정의
    track: U3dAppCameraTrack
        검증하고 깊게 복사한 저장 정보
    path: UCameraTrackModePath
        현재 앱을 바꾸기 전에 계산한 경로와 실제 거리

    motionProfile: UCameraTrackModeMotionProfile | null
        상태 변경 전에 검증한 재생 일정이며 별도 설정이나 이동 거리가 없으면 null

UCameraTrackModeViewHandle 부분 타입 명세
    이 명세에서 사용하는 필드:
        _startRecording: (canvas: HTMLCanvasElement) -> boolean
            전달한 렌더 캔버스에서 녹화를 시작했으면 true를 반환한다.
        _isRecording: () -> boolean
            현재 새 화면을 녹화하는 중인지 반환한다.
        _requestRecordingFrame: () -> void
            현재 캔버스 비디오 트랙에 프레임 캡처를 요청한다.
        _stopRecording: (save?: boolean) -> void
            녹화를 종료한다. save가 false이면 아직 저장 요청을 받지 않은 녹화를 취소한다.

UCameraTrackModeViewState 타입 정의
    tool: 'draw' | 'edit' | 'insert' | 'navigate'
    points: Array<Vector3Like>
        월드 좌표의 트랙 점 목록
    pointProgresses: Array<number>
        원본 트랙 점과 같은 순서의 0~1 경로 호 길이 진행률이며 편집 화면은 읽기 전용으로 사용한다.
    selectedIndex: number
        선택한 점의 인덱스이며 선택이 없으면 -1
    duration, height: number
        duration은 기본 이동 시간 또는 속도 기준의 기본 계산 시간(초), height는 새 점의 장면 높이에 더하는 월드 Z 좌표 오프셋
    pointSize: number
        트랙 점과 시선 지점 구체의 기본 크기에 대한 표시 비율이며 10~200의 정수 백분율
    lookAtBlendPercent: number
        트랙 호 길이에 대한 최대 시선 전환 길이의 5~30 정수 백분율
    timingMode: 'duration' | 'speed'
        시간 또는 실제 속도 기준 재생
    speed: number
        속도 기준의 지정 m/s 또는 시간 기준의 평균 m/s
    segmentSpeeds: Array<number | null>
        구간 순서의 개별 순항 속도이며 null은 기본 속도
    pointStops: Array<number>
        포인트 순서의 정차 초이며 0은 정차 없음
    defaultSpeed: number
        개별 속도가 없는 구간의 기본 m/s
    hasMotionProfile: boolean
        유효한 구간 재생 일정이 있는지 여부
    playbackDuration: number
        가감속·정차를 포함한 실제 전체 재생 초
    stopRemaining?: number
        현재 정차의 남은 초
    distance: number
        샘플링한 트랙의 실제 3차원 미터 거리
    elapsed: number
        현재 트랙 위치에 대응하는 재생 시간(초)
    events: Array<U3dAppCameraTrackEvent>
        정렬된 현재 이벤트 레코드 복사본
    eventSelectionVersion: number
        트랙 불러오기 성공·트랙 비우기에 증가하여 같은 id라도 이전 편집 초안을 초기화하는 식별값
    eventPositionRevision: number
        명시적 seek·트랙 비우기와 그 실행 취소에서 증가하여 이벤트 위치의 갱신 시점을 알리는 식별값
    trackingPointSelected: boolean
        공유 이동 기즈모의 편집 대상이 시선 지점인지 여부
    lookAtKeyframes: Array<U3dAppCameraTrackLookAtKeyframe>
        시작 진행률 순서의 시선 키프레임 목록
    lookAtKeyframePicking: number | null
        장면에서 월드 좌표를 선택 중인 시선 키프레임의 시작 진행률이며 선택 중이 아니면 null
    lookAtKeyframePickingEnd?: number
        장면에서 월드 좌표를 선택 중인 시선 구간의 종료 진행률
    selectedLookAtKeyframe: number | null
        편집 대상으로 선택한 시선 키프레임 진행률이며 키프레임을 선택하지 않았으면 null
    positionOffset: Vector3Like
        전체 트랙에 적용하는 선택 기준의 XYZ 위치 오프셋
    positionOffsetSpace: 'local' | 'world'
        카메라 로컬 축 또는 월드 좌표의 위치 기준
    rotationOffset: Vector3Like
        전체 트랙에 적용하는 카메라의 로컬 XYZ 회전 각도(도)
    loop, smooth: boolean
    progress: number
        0 이상 1 이하의 현재 트랙 위치
    previewing, playing: boolean
    playbackDirection: 1 | -1
    canInsertPoint: boolean
        중간 점을 삽입할 유효 경로가 있는지 여부
    canUndo: boolean
        완료된 트랙 편집의 실행 취소 기록이 있는지 여부
    canPreview?: boolean
        트랙에 재생 가능한 길이가 있는지 여부
    message?: string

UCameraTrackMode 클래스 정의
    역할: 앱이 소유한 카메라 트랙의 편집과 미리보기를 제어한다.
    의존: THREE — 선택 점의 월드 이동 대리 객체와 재사용 방향 자세 계산값; 생성자: {new Object3D(), new Vector3(), new Matrix4(), new Quaternion()}

    _disposed: boolean = false
        해제가 시작되었는지 여부
    _camera: PerspectiveCamera | OrthographicCamera
        메인 카메라의 투영·속성을 복제한 촬영 카메라
    #points: Array<Vector3> = 빈 배열
    #trackUndo: Array<() -> void> = 빈 배열
        선택·반경과 트랙 변경을 되돌릴 최대 50개의 복원 함수
    #curvePointIndices: Array<number> = 빈 배열
        보간 경로의 제어점과 원본 트랙 배열 사이의 인덱스 대응
    #curveReversalProgresses: Array<number> = 빈 배열
        곡선에서 인접 제어 구간이 거의 같은 선을 되짚는 제어점의 호 길이 진행률
    #selectedIndex: number = -1
    #tool: string = 'draw'
    #drawGesture: {pointerId: number, x: number, y: number, dragged: boolean} | null = null
        장면에서 시작한 기본 포인터의 위치와 이동 여부이며 일반 지도 조작과 함께 관찰한다.
    #duration: number = 10
    #speed: number = 10
    #timingMode: string = 'speed'
        선택 기준은 지정 값을 유지하고 다른 속도·시간 값은 경로에 맞춰 계산한다.
    #segmentSpeeds: Array<number | null> = 빈 배열
    #pointStops: Array<number> = 빈 배열
    #pointProgresses: Array<number> = 빈 배열
    #motionProfile: UCameraTrackModeMotionProfile | null = null
    #motionElapsed: number = 0
        현재 회차의 일정 경과 초이며 정차 중에도 증가한다.
    #distance: number = 0
        높이 변화를 포함한 샘플링 경로의 실제 미터 거리
    #distanceSamples: Array<object> = 빈 배열
        기존 트랙 progress와 실제 누적 distance를 저장한 오름차순 표본
    #distanceBetweenMeters: function(Vector3Like, Vector3Like): number
        두 월드 위치의 미터 거리를 계산하도록 생성자에서 주입한 함수
    #height: number = 5
    #pointSize: number = 100
        트랙 점과 시선 지점 구체에 적용하는 표시 비율(%)
    #loop: boolean = false
    #smooth: boolean = true
    #progress: number = 0
    #playing: boolean = false
    #cancelRecordingFinish: (() -> void) | null = null
        마지막 화면의 녹화 종료를 기다리는 렌더 콜백·애니메이션 프레임·타이머의 취소 함수
    #playbackDirection: 1 | -1 = 1
    #lastTime: number | null = null
    #preview: object | null = null
        미리보기 전 메인 카메라의 참조·자세·위쪽 방향과 지도 타겟
    #gizmo: TransformControls | null = null
        점 편집 도구에서만 활성화하는 월드 축 이동 컨트롤
    #gizmoTarget: Object3D
        선택 점의 월드 좌표를 기즈모에 전달하며 트랙 그룹의 원점 이동과 독립적인 대리 객체
    #events: Map<string, U3dAppCameraTrackEvent> = 빈 Map
        등록 순서를 유지하는 마커 저장소
    #eventSequence: number = 0
        자동 마커 id의 증가 번호
    #eventLoopIndex: number = 0
    #eventStartPending: boolean = true
        다음 재생 tick에서 진행률 0의 시작 마커를 알릴지 여부
    #eventRevision: number = 0
        재생 경로가 바뀌면 이전 경로의 남은 알림을 취소할 식별값
    #emittingEvents: boolean = false
        동기 콜백 중 재생 갱신의 중첩 진입을 막는 상태
    #eventSelectionVersion: number = 0
    #eventPositionRevision: number = 0
    #positionOffset, #rotationOffset: Vector3 = 영벡터
        선택 기준의 카메라 위치 이동량과 카메라 로컬 XYZ 회전 각도(도)
    #positionOffsetSpace: 'local' | 'world' = 'local'
        위치 이동량에 적용할 기준 축
    #baseRotation, #offsetRotation: Quaternion
        이동이 반영된 시선·경로 회전과 설정된 로컬 회전 오프셋
    #unshiftedRotation: Quaternion
        트랙의 현재 진행률에서 위치 이동 전의 시선·경로 회전
    #offsetVector: Vector3, #offsetBasis: Quaternion
        위치 이동량을 월드 벡터로 변환하는 임시 벡터와 회전
    #fixedTrackingPoint: Vector3 | null = null
        고정 시선의 월드 좌표
    #lookAtKeyframes: Array<CameraTrackLookAtKeyframe> = 빈 배열
        시작 진행률, 선택적 종료 진행률과 Vector3 시선 좌표를 가진 키프레임 목록
    #lookAtBlendPercent: number = 10
        트랙 호 길이에 대한 최대 시선 전환 길이의 백분율
    #lookAtTransitions: Array<{start: number, end: number, from: CameraTrackLookAtKeyframe, to: CameraTrackLookAtKeyframe}> = 빈 배열
        서로 인접한 대상 간 직접 전환의 진행률 범위와 양쪽 키프레임 참조
    #selectedLookAtKeyframe: CameraTrackLookAtKeyframe | null = null
        선택한 시선 키프레임의 참조
    #trackingPointPicking: {progress: number, endProgress?: number} | null = null
        장면에서 시선을 지정할 키프레임의 시작과 선택적 종료 진행률이며 선택 중이 아니면 null이다.
    #trackingMarkerPoint: Vector3 | null = null
        공유 시선 구체가 표시하는 월드 좌표의 참조이며 대상이 바뀌었는지 확인한다.
    #trackingMarkerRadius: number = 1
        시선 구체의 대상 좌표가 바뀔 때 계산하여 보관하는 기본 월드 반경
    #trackingPointSelected: boolean = false
        트랙 점 대신 시선 지점을 공유 기즈모·드래그 대상으로 선택했는지 여부
    #trackingMarker: Mesh
        외부 장면에서 깊이를 공유하고 고정 시선 또는 선택한 키프레임의 위치를 표시하는 구체
    #trackingMarkerTexture: CanvasTexture
        시선 표시만 소유하는 캔버스 텍스처
    #trackPointMesh: UInstancedMesh | null = null
        외부 장면에서 공유 구체를 그리는 단일 트랙 점 메시
    #trackPointRadius: number | null = null
        그리거나 불러올 때 정한 공통 기본 월드 반경이며 빈 트랙에서는 null
    #coloredPointIndex: number = -1
        선택 색을 마지막으로 적용한 트랙 점 인덱스
    #rotationOrigin: Vector3
        큰 월드 위치와 분리하여 방향 자세를 계산할 영벡터
    #rotationMatrix: Matrix4
        기존 카메라 up에 맞춘 방향 회전 행렬
    #nextRotation: Quaternion
        직선 코너의 다음 선분 자세를 보관할 재사용 값
    #lookAtPathRotation: Quaternion
        키프레임 위치의 경로 자세와 전환 가중치를 반영한 상대 회전을 계산하는 재사용 값
    #lookAtTargetRotation: Quaternion
        키프레임의 목표 자세와 경로 자세에서 목표 자세까지의 상대 회전을 보관할 재사용 값
    #curveRotations: Array<Quaternion>
        곡선의 인접 네 접선 자세를 계산·보간할 재사용 값

    constructor(app: U3dApp, distanceBetweenMeters: function(Vector3Like, Vector3Like): number)
        의존:
            U3dApp — 앱의 촬영 환경과 렌더·입력·저장 연결; 함수: {getCamera(), getContainer(), getSceneComment(), getExternalScene(), getMapControl(), exportCameraTrack(), importCameraTrack()}; 속성 읽기: {_curControl, _freeFlyControl}
            THREE — 트랙 선과 카메라 표시 자원 생성; 생성자: {new Group(), new Raycaster(), new Plane(), new Vector3(), new Line(), new LineSegments(), new BufferGeometry(), new LineBasicMaterial(), new Float32BufferAttribute()}; 함수: {clone(), setAttribute(), add()}
        동작:
            메인 카메라를 복제하여 CameraTrackCamera로 이름을 정하고 트랙 선·카메라 외형 표시를 소유 그룹에 넣는다. 두 표시는 깊이 검사 없이 주석 장면에 겹쳐 그리며 프러스텀 제외를 끈다.
            눈 문양의 고정 시선 구체를 별도로 만든다. 트랙 그룹에 넣지 않고 외부 장면에 직접 추가하여 모델·지형과 깊이를 공유하게 한다.
            단일 트랙 점 인스턴스 메시를 만들어 외부 장면의 별도 자식으로 추가한다.
            주입받은 월드 좌표 쌍의 실제 미터 거리 함수를 보관하여 트랙의 누적 거리 계산에 사용한다.
            UI의 이벤트 저장·삭제를 제어기에 연결한다. 기존 data의 편집 문자열은 JSON 계약으로 깊게 복사한 뒤 변환하며 undefined만 빈 문자열로 표시한다.
            UI 옵션 콜백의 RangeError는 안내에 반영하여 다시 그리며 다른 예외는 전달한다.
            UI의 구간 속도·정차를 해당 편집 처리에 연결한다.
            UI의 시선 키프레임 지정에는 시작과 선택적 종료 진행률을 전달한다. 이동·삭제에는 시작 진행률을 전달한다.
            UI의 카메라 오프셋 축과 위치 기준 변경을 기존 설정의 부분 변경으로 전달한다.
            선택 점을 옮길 월드 축 이동 기즈모를 준비한다.
            지도·현재·자유 비행 컨트롤 중 enabled가 boolean인 서로 다른 객체의 기존 활성값을 보관한다. 기존 카메라 비행을 중단하고 그리기 입력을 연결하여 빈 트랙을 표시한다. 그리기 도구에서 기존 활성값으로 화면 이동과 확대·축소를 허용한다.
            편집 화면 생성 이후 준비가 실패하면 소유 자원을 해제하고 원래 오류를 전달한다.

    #createTrackPointMesh() -> UInstancedMesh
        의존:
            THREE — 공유 구체·조명 독립 음영·기본 불투명 재질; 생성자: {new SphereGeometry(), new BufferAttribute(), new MeshBasicMaterial()}; 함수: {getAttribute(), getX(), getZ(), setAttribute()}
            U3dApp — 인스턴스 자원에 사용할 렌더러; 함수: {getRenderer()}
            UInstancedMesh — 단일 메시로 트랙 점 인스턴싱; 생성자: {new UInstancedMesh()}
        동작:
            반경 1·가로 16·세로 12 구획의 구체를 만든다. 각 법선의 max(0,z×0.8-x×0.6)로 0.45~1의 회색 vertex color를 넣어 장면 조명과 독립적인 구형 명암을 만든다.
            vertexColors=true·toneMapped=false인 불투명 MeshBasicMaterial을 공유하는 UInstancedMesh를 초기 용량 16·CameraTrackPoints 이름·현재 렌더러·createEntities=true·useHighLowPosition=false로 생성한다.
            userData.exceptAO를 true로 설정하여 GTAO 법선·깊이 출력에서 제외하고 메시를 숨긴 채 반환한다.

    #createTrackingMarker(document: Document) -> Mesh
        의존:
            Web API — 그라데이션·눈 문양 캔버스; 함수: {createElement(), getContext(), createRadialGradient(), addColorStop(), fillRect(), beginPath(), arc(), fill(), stroke(), moveTo(), quadraticCurveTo(), closePath()}
            THREE — 소유 구체와 문양 텍스처; 생성자: {new CanvasTexture(), new SphereGeometry(), new Mesh(), new MeshBasicMaterial()}; 함수: {getAttribute(), getX(), getY(), setXY()}
        동작:
            96×96 캔버스에 방사형 그라데이션과 눈 윤곽·동공을 그리고 SRGB CanvasTexture로 보관한다.
            반경 1·가로 24·세로 16 구획의 SphereGeometry를 만들고 각 정점 XY를 0~1로 투영한 UV로 바꾼다.
            텍스처와 톤 매핑 해제 옵션의 불투명 MeshBasicMaterial을 사용하여 기본 깊이 검사·쓰기를 유지한다.
            CameraTrackLookAtPoint 이름을 지정하고 userData.exceptAO를 true로 설정하여 GTAO 법선·깊이 출력에서 제외한 뒤 메시를 숨긴 채 반환한다.

    #createGizmo() -> void
        의존:
            U3dApp — 기즈모 카메라와 고정된 편집 장면; 함수: {getCamera(), getSceneComment()}
            UScene — 대리 객체와 기즈모를 개별 자식으로 등록; 함수: {add()}
            TransformControls — 선택 점의 월드 이동; 생성자: {new TransformControls()}; 함수: {setMode(), setSpace(), setSize(), addEventListener(), removeEventListener()}; 속성 읽기: {_onPointerDown, _onPointerHover, _onPointerMove, _onPointerUp}
            Web API — 기즈모 자동 DOM 입력 제거; 함수: {removeEventListener()}
        동작:
            현재 메인 카메라와 촬영 입력 영역으로 TransformControls를 만들고 translate 모드·world 공간·크기 0.9를 지정한다.
            컨트롤이 자동 등록한 포인터 리스너를 제거하여 트랙 편집기가 포인터·캡처·취소를 단독으로 관리하게 한다.
            주석 장면의 UScene.add()가 객체 하나를 받는 계약에 맞춰 대리 객체를 먼저 추가하고 기즈모를 별도 add() 호출로 추가한다. 두 객체를 트랙 그룹의 형제로 두어 첫 점 이동 중에도 기즈모 부모 변환을 고정한다.
            objectChange는 해제되지 않았고 진행 중 제스처가 기즈모 이동일 때만 해당 제스처에 보관한 정확한 점 참조와 대리 객체 위치를 이동 처리에 전달한다. 이 콜백의 제거 함수도 소유 목록에 저장한다.

    #syncGizmo() -> void
        의존:
            U3dApp — 현재 편집 카메라; 함수: {getCamera()}
            TransformControls — 선택 대상과 표시 상태 동기화; 함수: {attach(), detach(), updateMatrixWorld()}; 속성 읽기·쓰기: {camera, enabled}; 속성 읽기: {object, dragging}
        동작:
            기즈모가 없으면 무동작이다. 기즈모 카메라가 현재 메인 카메라와 다르면 진행 중 제스처를 취소하고 카메라를 교체한다.
            시선 지점 선택 상태이면 고정 지점을, 그 외에는 선택 트랙 점을 대상으로 정한다. 해제되지 않았고 edit 도구이며 미리보기·시선 지점 지정 중이 아니고 대상 점이 있을 때만 기즈모를 활성화한다. 그 외에는 비활성화·분리하여 숨긴다.
            표시할 때 드래그 중이 아니면 선택 점을 대리 객체 위치에 복사한다. 대리 객체가 아직 연결되지 않았으면 attach하고 행렬을 갱신한다. 드래그 중에는 컨트롤이 계산한 대리 객체 위치를 덮어쓰지 않는다.

    #gizmoPointer(event: PointerEvent, button: number = event.button) -> object | null
        동작: 캔버스 기준 정규 좌표를 구할 수 없으면 null이다. 그 외에는 정규 좌표 x·y와 지정 button 값을 반환하여 기즈모의 포인터 API에 전달한다.

    #bindInput() -> void
        의존: Web API — 편집 영역의 포인터·키보드와 문서 상태 연결; 함수: {addEventListener(), removeEventListener(), getRootNode(), matches(), preventDefault(), stopPropagation()}
        동작:
            편집 영역을 키보드 포커스 대상으로 만들고 선택·삽입 시작과 캡처한 편집 포인터의 이동·해제를 연결한다. pointercancel·lostpointercapture는 진행 중 편집을 취소하며 contextmenu는 막는다. 제거 함수는 소유 목록에 보관한다.
            같은 등록·해제 방식으로 캔버스의 그리기·점 편집 입력을 연결한다.
            ShadowRoot의 capture keydown에서 Ctrl·Meta+Z를 받되 Shift·Alt·조합문자 입력·input·textarea·select·contentEditable은 제외한다. 실행 취소를 처리했을 때만 기본 입력과 전파를 막는다.
            Enter는 그리기 완료, Escape는 미리보기 종료 또는 삽입 취소 시 edit·그 외 화면 이동, Delete·Backspace는 선택 점 삭제로 연결하고 기본 처리와 앱 키 입력 전파를 막는다.
            문서 표시 상태가 바뀌면 재생 시각을 비운다. 창 포커스를 잃으면 진행 중 드래그를 취소하고 재생 시각을 비운다.

    #bindSceneInput(listen: function) -> void
        의존:
            U3dApp — 장면과 이벤트 연결 영역 조회; 함수: {getContainer(), getCanvas()}
            Web API — 입력 경로와 포인터 해제 위치 확인; 함수: {composedPath(), getRootNode(), elementFromPoint(), stopPropagation()}
        동작:
            컨테이너의 capture pointerdown에서 시작 경로에 캔버스가 있는 입력을 받는다. 그리기는 기본 포인터의 왼쪽 버튼이 눌린 시작 위치·포인터 ID·이동 여부를 보관하고 다른 포인터가 시작되면 기존 후보를 비운다. 점 편집의 기본 포인터는 점 편집 처리에 넘긴다. 그리기 입력과 빈 장면의 편집 입력은 기존 지도 컨트롤에 전달한다.
            컨테이너의 capture pointermove에서 점 편집 중 버튼을 누르지 않은 캔버스 포인터의 위치로 기즈모 강조를 갱신한다.
            문서의 capture pointermove에서 같은 그리기 포인터 좌표가 시작 위치와 한 번이라도 달라지면 드래그로 기록한다. capture pointerup에서 후보를 비우고 해제 좌표에 캔버스가 실제로 있을 때 파일 상태 정리·포커스를 요청한다. 그리기가 허용되고 드래그 기록이 없으며 시작 좌표와 같을 때 끝 점을 추가한다. pointercancel·lostpointercapture에서 해당 후보를 비운다.
            컨테이너의 capture click·dblclick에서 그리기·점 편집 중 캔버스 클릭의 앱 상위 전파를 막는다. 점 편집 클릭에서 파일 상태를 정리하고 편집 영역을 단축키의 포커스 대상으로 사용한다.

    #isDrawing() -> boolean
        동작: 도구가 draw이며 미리보기·시선 지점 지정 중이 아닐 때 true이다.

    #isEditing() -> boolean
        동작: 도구가 edit이며 미리보기·시선 지점 지정 중이 아닐 때 true이다.

    #syncSceneInput() -> void
        동작:
            해제되었으면 무동작이다.
            그리기·화면 이동 또는 전용 제스처를 소유하지 않은 점 편집이면 보관한 원래 컨트롤 활성값을 적용한다. 점·기즈모 드래그, 중간 삽입, 시선 지점 지정과 미리보기 중에는 카메라 컨트롤을 중단한다. 활성 여부가 바뀔 때만 컨트롤을 갱신한다.
            일반 점 편집 중에만 현재 캔버스의 기본 터치 스크롤을 막아 캡처한 포인터가 페이지 스크롤로 취소되지 않게 한다.

    #setControls(allowNavigation: boolean) -> void
        의존: UFlyControls — 독립 고도 보정 타이머 중지·복원; 함수: {deactive(), active()}; 속성 읽기: {_updateId}
        동작:
            보관한 컨트롤을 순회하며 allowNavigation이 false이고 _updateId가 null·undefined가 아니며 deactive가 함수이면 비활성화하고 중지 목록에 넣는다.
            allowNavigation이 true이고 중지 목록에서 제거한 컨트롤의 원래 활성값이 true이면 active()를 실행한다. 각 컨트롤의 enabled는 allowNavigation이 true일 때 원래 활성값, 그 외에는 false로 설정한다.
            독립 타이머가 없는 지도 컨트롤에는 enabled만 바꾸어 active()의 저장 시점 복원을 실행하지 않는다.

    #stopMotion() -> void
        의존:
            U3dApp — 기존 카메라 이동 중단; 함수: {stopFly()}
            UMapControls — 컨트롤 비행 중단; 함수: {stopFly()}
        동작: 앱의 비행을 중단하고 보관한 각 컨트롤에 stopFly가 있으면 호출하여 비활성 컨트롤의 독립 tween도 중단한다.

    _setSpeed(speed: number) -> void
        동작:
            같은 speed 기준·같은 속도이면 무동작이다. 먼저 지정 기본 속도로 일정을 계산하고 성공한 뒤 기준과 값을 저장하여 기본 시간·일정을 반영한다. 실패는 기존 상태를 보존한 채 전달한다.
            진행률·주기·시작 마커 준비·이벤트 revision은 유지하고 이전 시각을 비운다. 현재 프레임의 남은 마커 알림은 유지하며 실제 거리가 1e-6 이하이면 재생을 멈춘다.

    _getSpeed() -> number
        동작: duration 기준에 일정이 있으면 실제 거리/일정 전체 시간, 그 외에는 지정 또는 계산 기본 속도를 반환한다.

    _setDuration(seconds: number) -> void
        동작:
            같은 duration 기준·같은 기본 시간이면 무동작이다. 먼저 실제 거리/seconds를 기본 속도로 일정을 계산한 뒤 기준·기본 이동 시간을 저장하고 기본 속도·일정을 반영한다. 실패는 기존 상태를 보존한 채 전달한다.
            진행률·주기·시작 마커 준비·이벤트 revision을 유지하고 이전 시각을 비운다. 현재 프레임의 남은 마커 알림은 유지한다.

    _getDuration() -> number
        동작: 일정이 있으면 가감속·정차를 포함한 실제 전체 시간, 없으면 기존 지정 또는 계산 시간을 반환한다.

    #syncTiming(profile: UCameraTrackModeMotionProfile | null) -> void
        동작: speed 기준은 거리/기본 속도로 기본 이동 시간을, duration 기준은 거리/기본 이동 시간으로 기본 속도를 계산한다. 준비된 일정으로 교체한다.

    #buildMotionProfile(speed: number, segmentSpeeds: Array<number | null> = this.#segmentSpeeds, pointStops: Array<number> = this.#pointStops) -> UCameraTrackModeMotionProfile | null
        동작: 현재 원본 점 진행률·누적 거리 콜백과 두 설정 배열·기본 속도로 이동 일정을 계산하여 반환한다.

    #replaceMotionProfile(profile: UCameraTrackModeMotionProfile | null) -> void
        동작:
            이전 일정에서 재생 방향을 기준으로 현재 정차 경과를 구한다. 미리보기 중 재생 방향의 종료 시각에 도착했다면 완료 상태도 보관한다.
            새 일정을 저장한다. null이면 일정 시각을 0으로, 완료 상태이면 재생 방향의 새 종료 시각으로 정한다. 그 외에는 현재 진행률의 도착 시각과 이전 정차 경과를 새 정차 길이에 제한해 보존한다.

    #setSegmentSpeed(index: number, speed: number | null) -> void
        동작: 미리보기·잘못된 구간 인덱스·동일값·null이 아닌 비유한수 또는 양수가 아닌 속도는 무동작이다. 그 외에는 속도 배열을 복사해 해당 값을 바꾸고 정차 배열과 함께 편집 처리에 전달한다.

    #setPointStop(index: number, seconds: number) -> void
        동작: 미리보기·잘못된 포인트 인덱스·동일값·비유한수 또는 음수 시간은 무동작이다. 그 외에는 정차 배열을 복사해 해당 값을 바꾸고 구간 속도 배열과 함께 편집 처리에 전달한다.

    #editMotionSettings(segmentSpeeds: Array<number | null>, pointStops: Array<number>) -> void
        동작:
            현재 기본 속도로 새 일정을 먼저 계산한다. RangeError는 안내에 반영하고 기존 설정·기록을 유지하며 그 외 예외는 전달한다.
            성공하면 한 건의 트랙 기록을 저장하고 두 배열을 교체한다. 안내를 비우고 현재 위치·정차 경과에 맞는 새 일정으로 바꿔 UI에 반영한다.

    #samplePoint(progress: number) -> Vector3
        동작: 현재 곡선과 그룹 원점에서 진행률의 새 월드 위치를 구해 반환한다.

    static #pointOnPath(curve: CurvePath<Vector3> | CatmullRomCurve3, origin: Vector3, progress: number) -> Vector3
        의존: THREE — 기존 트랙 진행률의 위치 계산; 함수: {getPoint(), getPointAt()}
        동작: CurvePath는 getPoint, 그 외 곡선은 getPointAt으로 기존 월드 호 길이 기준의 위치를 구하고 origin을 더한 새 월드 좌표를 반환한다.

    static #makePath(points: Array<Vector3>, smooth: boolean, distanceBetweenMeters: function(Vector3Like, Vector3Like): number) -> UCameraTrackModePath
        의존:
            distanceBetweenMeters — 주입받은 실제 3차원 거리 계산; 콜백: {distanceBetweenMeters()}
            THREE — 곡선 구성과 직선 트랙의 정확한 코너 진행률; 생성자: {new Vector3(), new CatmullRomCurve3(), new CurvePath(), new LineCurve3()}; 함수: {getLength(), getCurveLengths(), add()}
        동작:
            첫 점 또는 영벡터를 원점으로 삼고 원점을 뺀 상대 좌표를 만든다. 상대 xyz의 Math.fround 값 중 비유한수가 있으면 RangeError이다. 직전 점과 거리 제곱이 1e-8을 넘는 점만 경로 구성에 사용하며 사용한 각 점의 원본 인덱스를 함께 보관한다.
            구별되는 연속 점이 두 개 미만이면 곡선은 null이다. smooth이며 세 점 이상이면 닫히지 않은 centripetal CatmullRomCurve3를, 그 외에는 LineCurve3를 이은 CurvePath를 만든다. 곡선 길이가 비유한수이면 RangeError이다.
            점·원점·상대 좌표·곡선·원본 인덱스 대응·모두 0인 원본 점 진행률·월드 길이·0인 실제 거리·빈 표본 배열로 새 path를 만든다. 곡선이 없거나 월드 길이가 1e-6 이하이면 반환하고 그 외에는 각 원본 점의 호 길이 진행률을 계산한다.
            구별되는 점 수의 32배를 64~2048로 제한한 분할 수로 0과 1을 포함한 균일 진행률을 만든다. CurvePath이면 각 구간 누적 월드 길이/전체 월드 길이의 코너 진행률도 중복 없이 포함한다.
            진행률을 정렬하여 월드 표본 위치를 구한다. 월드 xyz가 비유한수이거나 원점 상대 표본 xyz의 Math.fround 값이 비유한수이면 RangeError이다. 앞 표본과의 주입 미터 거리가 비유한수·음수이거나 누적 합이 비유한수여도 RangeError이다.
            실제 거리를 누적하고 각 progress·누적 distance를 새 path에 저장하여 반환한다. 기존 앱·편집 상태와 렌더 자원은 변경하지 않는다.

    static #controlPointProgresses(curve: CurvePath<Vector3> | CatmullRomCurve3, indices: Array<number>, count: number, length: number) -> Array<number>
        의존: THREE — 실제 곡선과 동일한 호 길이 표; 함수: {getCurveLengths(), getLengths(), MathUtils.lerp()}
        동작: 원본 점을 순서대로 순회하며 중복 제거 뒤 제어점 인덱스 대응을 진행시킨다. 직선 경로는 이전 누적 구간 길이/전체 길이를 사용한다. CatmullRom은 제어점 매개변수에 해당하는 getLengths 표본 사이 누적 길이를 보간하여 전체 길이로 나눈다. getUtoTmapping과 같은 표를 역방향으로 읽어 제어점 위치와 진행률을 맞추며 연속 중복 점은 같은 진행률을 갖는다.

    static #record(value: unknown, name: string) -> object
        동작: null·비객체·배열 또는 Object.prototype·null 이외의 프로토타입이면 TypeError이다. own Symbol 속성·값 descriptor가 아닌 접근자·함수인 own toJSON이 있으면 비열거 속성도 TypeError이다. own enumerable 데이터 속성만 Object.fromEntries로 새 평문 객체에 복사하여 반환하고 getter·setter·toJSON은 호출하지 않는다.

    static #array(value: unknown, name: string) -> Array<unknown>
        동작: 배열이 아니거나 프로토타입이 Array.prototype·null 이외이면 TypeError이다. own Symbol을 거부하며 length와 유효 인덱스를 제외한 추가 속성 및 접근자도 거부한다. 각 인덱스가 own 데이터 속성인지 descriptor로 확인하며 빈 슬롯을 거부하고 인덱스 순서의 값을 새 배열로 반환한다.

    static #copyJson(value: unknown, parents: Set<object> = new Set()) -> unknown
        동작:
            null·문자열·boolean·유한수는 그대로 반환한다. 그 외 비객체나 현재 조상 집합에 있는 객체는 TypeError이다.
            현재 객체를 조상 집합에 넣고 배열은 밀집 인덱스 값, 객체는 평문 own enumerable 값을 재귀 복사하여 새 배열 또는 Object.fromEntries 객체로 반환한다. finally에서 조상 집합에서 제거하여 비순환 공유 객체를 각각 복사할 수 있게 한다.

    static #readOffset(value: unknown, name: string, current?: Vector3Like) -> Vector3Like
        동작: 평문 객체의 x·y·z를 읽는다. current가 주어졌으면 생략한 성분에 현재 값을 쓰고, 그 외에는 세 성분이 모두 필요하다. 숫자가 아니면 TypeError, 유한하지 않으면 RangeError이다. 검증한 성분의 새 레코드를 반환한다.

    _setOffset(options: U3dAppCameraTrackOffsetOptions) -> void
        동작: 위치 기준과 위치·회전 오프셋의 제공 성분을 검증하고 생략된 기준·그룹·성분은 기존 값을 쓴다. 전체 검증을 끝낸 뒤 오프셋 설정을 교체한다. 현재 트랙 진행률의 촬영 자세를 계산하고 미리보기 중이면 그 자세를 메인 카메라에도 적용한다. 편집 UI를 갱신한다.

    _getOffset() -> U3dAppCameraTrackOffset
        동작: 위치와 회전 오프셋을 새 평문 객체 두 개로 복사하여 반환한다.

    #setOffsetValues(position: Vector3Like, rotation: Vector3Like) -> void
        의존: THREE — 로컬 XYZ 회전 오프셋 계산; 생성자: {new Euler()}; 함수: {MathUtils.degToRad(), setFromEuler()}
        동작: 위치·회전 성분을 보관한다. 회전 성분을 360으로 나눈 나머지를 라디안으로 바꾸고 XYZ Euler 각도로 로컬 회전 쿼터니언을 계산한다.

    static #readPositionOffsetSpace(value: unknown) -> 'local' | 'world'
        동작: 'local' 또는 'world'를 반환하고 그 외는 RangeError로 거부한다.

    static _prepareTrack(value: unknown, distanceBetweenMeters: function(Vector3Like, Vector3Like): number) -> UCameraTrackModeTrackImport
        의존: THREE — 검증한 점의 모델 좌표 준비; 생성자: {new Vector3()}
        동작:
            문자열이면 JSON.parse하고 평문 객체로 검사한다. type이 shooting-track이 아니면 TypeError, version이 1·2·3·4·5 중 하나가 아니거나 coordinateSystem이 EPSG:3857이 아니면 RangeError이다.
            points 배열의 각 객체를 검사하여 x·y·z가 숫자가 아니면 TypeError, 비유한수이면 RangeError로 거부하고 세 좌표만 가진 새 레코드를 만든다.
            playback 객체의 기준은 speed·duration 중 하나여야 하며 loop와 smooth는 boolean이어야 한다. 선택 기준의 값과 height는 숫자·유한수를 검사하고 속도·시간은 양수여야 한다. 잘못된 종류는 TypeError, 수치 범위는 RangeError이다.
            선택적 pointSize는 10~200의 정수, pointRadius는 0.25~12의 유한수로 검사해 제공한 값만 track에 복사한다. 잘못된 종류는 TypeError, 값이 유효 범위를 벗어나거나 pointSize가 정수가 아니면 RangeError이다.
            선택적 lookAtBlendPercent는 version 5에서만 허용한다. 제공한 값이 숫자가 아니면 TypeError, 비유한수이거나 5~30의 정수가 아니면 RangeError로 거부한다. 검증한 값을 track에 복사한다.
            version 1에 segmentSpeeds·pointStops가 있으면 RangeError이다. version 2~5에서 각 배열을 생략하면 구간 수만큼 null·점 수만큼 0을 쓴다. 제공한 배열은 밀집 배열로 검사하여 구간 속도는 null 또는 유한한 양수, 정차는 0 이상 유한수여야 한다. 길이는 각각 max(점 수-1, 0)·점 수와 정확히 같아야 한다. 잘못된 종류는 TypeError, 범위·길이는 RangeError이다.
            events 배열은 공백만 있지 않은 문자열 id·고유 id·0~1 유한 progress를 검사한다. 같은 id와 수치 범위는 RangeError, 잘못된 타입·빈 id는 TypeError이다. data가 undefined이면 생략하고 그 외에는 깊게 복사한다.
            trackingPoint가 undefined가 아니면 평문 객체로 검사하여 x·y·z가 숫자가 아니면 TypeError, 비유한수이면 RangeError로 거부한다. 세 좌표만 새 레코드로 복사하며 필드가 없는 구파일은 그대로 허용한다.
            lookAtKeyframes가 있으면 version 3 이상이어야 한다. 밀집 배열의 각 레코드에 대해 0~1 유한 progress와 유한 x·y·z의 target을 검증한다. 중복된 시작 진행률은 거부하고 복사한 키프레임은 시작 진행률 순서로 정렬한다.
            endProgress가 있으면 version 5여야 한다. 수치가 아니면 TypeError로, 유한수가 아니거나 progress보다 크지 않거나 1을 넘으면 RangeError로 거부한다. 검증한 종료 진행률을 해당 레코드에 복사한다.
            positionOffset 또는 rotationOffset이 제공되면 version 3 이상이어야 한다. 각 오프셋은 평문 객체의 유한한 x·y·z 숫자이고 검증한 세 성분만 복사한다. version 4·5의 positionOffsetSpace는 'local' 또는 'world'로 검증하며 이전 버전의 해당 필드는 거부한다.
            정본 필드만 가진 새 track·새 Vector3 점과 곡선·거리 path를 만든다. 기준 값이 speed이면 그대로, duration이면 실제 거리/기본 시간으로 기본 속도를 구해 새 일정도 계산한다. 선택 배열은 입력에 제공했을 때만 track에 포함한다. track·path·motionProfile을 반환하며 현재 앱 상태는 바꾸지 않는다.

    _exportTrack() -> U3dAppCameraTrack
        동작:
            메타데이터·평문 점 좌표·활성 기준의 기본 값·반복·높이·곡선·정렬 이벤트로 새 track을 만든다.
            시선 구간이 있거나 시선 전환 길이가 기본값과 다르면 version 5와 명시 positionOffsetSpace를 쓴다. 기본값과 다른 전환 길이는 lookAtBlendPercent에 저장한다. 해당 조건에 들지 않고 0이 아닌 로컬 위치 오프셋이나 값이 모두 0인 월드 위치 설정이 있으면 version 4와 명시 positionOffsetSpace를 쓴다. 그 외에는 시선 지점이나 0이 아닌 월드 위치·회전 오프셋이 있으면 version 3, 명시 속도나 양수 정차가 있으면 version 2, 기본 설정이면 version 1을 쓴다.
            시작 진행률 순서로 시선 키프레임을 저장한다. 시선 구간이면 종료 진행률을 함께 저장한다. 각 오프셋은 0이 아닌 성분이 있을 때만 평문 좌표로 내보낸다. 재생 배열은 실제 설정이 있는 배열만 playback에 넣는다. 고정 시선·키프레임 좌표·이벤트 data는 독립적으로 복사한다. 현재 진행률·일정 경과·콜백·리스너는 저장하지 않는다.
            표시 비율이 기본값과 다르면 pointSize에, 기본 반경이 정해져 있으면 pointRadius에 저장한다. 표시 속성은 버전 선택에 영향을 주지 않는다.

    _importTrack(prepared: UCameraTrackModeTrackImport) -> void
        의존: THREE — 저장한 고정 시선 좌표의 독립 복원; 생성자: {new Vector3()}
        동작:
            진행 중 제스처를 취소하고 미리보기를 끝내 편집 시점을 복원한 뒤 카메라 이동을 중단한다.
            시선 지점 지정을 끈다. 준비한 trackingPoint가 있으면 새 Vector3로 지정하고 편집 대상으로 선택하며 트랙 선택 인덱스를 -1로 비운다. 없으면 기존 고정 지점을 비우고 준비한 path의 첫 점을 선택한다.
            시선 전환 길이는 저장값 또는 기본값 10%로 복원한다. 검증한 lookAtKeyframes의 시작과 선택적 종료 진행률을 가져오고 각 좌표를 새 Vector3로 만들어 이전 목록과 파생 전환 범위를 교체한다. 선택한 키프레임을 비운다.
            검증한 위치·회전 오프셋을 복원하고 생략된 오프셋은 모든 성분을 0으로 초기화한다. version 4·5는 명시 위치 기준을, positionOffset이 있는 version 3은 월드 기준을, 그 외에는 로컬 기준을 사용한다.
            준비한 path의 점과 구간 속도·정차 배열로 교체한다. 생략 배열은 구간 수의 null·점 수의 0으로 채우며 이전 일정·일정 경과를 null·0으로 비운다. 표시 비율과 기본 반경을 복원한다. 각각 생략 시 표시 비율은 100%를 적용하고 기본 반경은 불러온 점에서 구한다. 이전 실행 취소 기록은 비운다. 트랙 점이나 고정 시선이 있으면 edit 도구, 둘 다 없으면 draw 도구로 바꾸며 활성 기준의 지정 속도 또는 시간과 반복·높이·곡선을 교체한다.
            복사한 이벤트로 새 Map을 만들고 자동 id 증가 번호·진행률·이벤트 주기 인덱스를 0으로 초기화하며 정방향과 시작 마커를 준비한다. eventSelectionVersion을 증가시켜 같은 id의 UI 초안도 새 트랙으로 초기화하며 안내를 비운다. 준비한 path와 검증된 motionProfile을 적용하여 렌더·파생 시간·속도와 현재 도구의 입력을 갱신한다. 통과 알림은 발생시키지 않는다.

    #distanceAtProgress(progress: number) -> number
        동작: 현재 거리 표본·전체 거리로 누적 거리 보간을 실행하여 반환한다.

    static #distanceAlongSamples(progress: number, samples: Array<{progress: number, distance: number}>, distance: number) -> number
        의존: THREE — 표본 사이 선형 보간; 함수: {MathUtils.lerp()}
        동작: 표본이 두 개 미만이거나 progress가 0 이하이면 0, 1 이상이면 전체 거리이다. 그 외에는 이진 탐색으로 진행률을 둘러싼 표본을 찾아 누적 미터 거리를 선형 보간한다. 준비 중인 path에도 현재 상태 변경 없이 같은 보간을 적용한다.

    #progressAtDistance(distance: number) -> number
        의존: THREE — 누적 거리에서 진행률 보간; 함수: {MathUtils.lerp()}
        동작: 표본이 두 개 미만이거나 distance가 0 이하이면 0, 전체 거리 이상이면 1이다. 그 외에는 이진 탐색으로 거리를 둘러싼 표본을 찾아 기존 트랙 진행률을 선형 보간한다. 두 표본의 거리가 같으면 뒤 표본의 진행률을 선택한다.

    _addEvent(options: U3dAppCameraTrackEventOptions) -> string
        처리 기준: 앱에서 타입과 범위를 검증한 마커 옵션을 받는다. 같은 id가 이미 있으면 Error이다.
        동작: id를 생략했으면 증가 번호에 기존 shooting-event- 접두어를 붙여 아직 쓰이지 않은 id를 선택한다. id·progress·data를 새 레코드로 Map 끝에 등록하고 UI에 반영한 뒤 id를 반환한다.

    _getEvents() -> Array<U3dAppCameraTrackEvent>
        동작: 진행률로 정렬한 마커별 새 레코드 배열을 반환한다. Map의 등록 순서를 정렬의 같은 진행률 순서로 유지하며 data는 복제하지 않는다.

    _removeEvent(id: string) -> boolean
        동작: Map에서 해당 id를 삭제하고 실제 등록이 제거되었으면 UI에 반영한다. 실제 등록이 제거되었는지를 반환한다.

    _clearEvents() -> void
        동작: Map이 비었으면 무동작이다. 아니면 마커 Map을 비우고 해제 중이 아닐 때만 UI에 반영한다. 앱 이벤트 리스너와 자동 id 증가 번호는 바꾸지 않는다.

    #saveEvent(originalId: string | null, options: U3dAppCameraTrackEventOptions) -> string
        의존: U3dApp — UI에서 새 이벤트 등록; 함수: {addCameraTrackEvent()}
        동작:
            id가 문자열이 아니거나 공백만 있으면 TypeError이다. progress가 숫자·유한수·0~1 범위 조건을 만족하지 않으면 RangeError이다. data가 undefined가 아니면 JSON 계약으로 깊게 복사한다. 이 단계는 기존 등록을 바꾸지 않는다.
            originalId가 null이면 검증한 값으로 앱에 새 이벤트를 등록하여 id를 반환한다. 수정이면 원래 id가 존재하는지와 변경할 id가 다른 등록과 중복되지 않는지를 검사하고 실패하면 Error이다.
            새 레코드로 원래 Map 위치를 교체하여 이름을 바꾸거나 같은 진행률이 되어도 등록 순서를 유지한다. 전체 이벤트 경로 revision은 유지하고 이전 레코드 참조만 바꿔 현재 프레임의 이전 예약이 전달되지 않게 한다. UI를 갱신하고 저장 id를 반환한다.

    #trackingSurfaceHits(normalized: Vector2Like, includeComments: boolean) -> Array<Intersection>
        의존: U3dApp — 깊이 공유 장면과 선택용 주석 장면의 표면 교차; 함수: {getExternalScene(), getSceneComment(), getInstanceScenesFromModelAndTerrainLayers(), intersectAtPixel()}
        동작: 외부 장면을 추가 교차 목록에 넣고 includeComments일 때만 주석 장면을 추가한다. 모델·지형과 이 장면들을 유효 루트로 삼아 정규 좌표·3D 교차·usevisible=true로 앱 교차를 구한다. 실제 Object3D이며 편집 보조물을 제외한 유효 표면만 걸러 반환한다.

    #isTrackingSurface(object: Object3D, roots: Set<Object3D>) -> boolean
        동작: 객체부터 부모를 따라가며 시선 구체·트랙 점 인스턴스 메시·촬영 그룹·기즈모·대리 객체·해제·수면·숨김·helper·barrier를 만나면 false이다. 그 전에 현재 루트 중 하나에 도달하면 true이며 루트와 연결되지 않았으면 false이다. 지형 표면도 허용한다.

    #worldHitPoint(hit: Intersection) -> Vector3 | null
        의존: THREE — 교차점의 월드 좌표 준비; 생성자: {new Vector3()}; 함수: {updateWorldMatrix(), applyMatrix4()}
        동작: hit.point의 x·y·z가 유한수가 아니면 null이다. 새 Vector3로 복사하고 InstancedMesh2이면 최신 object.matrixWorld로 객체 로컬 좌표를 월드 좌표로 보정한다. 일반 교차점은 그대로 사용하며 결과 성분이 모두 유한할 때만 새 위치를 반환한다. 선택한 월드 좌표만 보관하며 객체 참조·인스턴스 슬롯을 추적하지 않는다.

    #findTrackingPoint(event: PointerEvent) -> Vector3 | null
        의존: U3dApp — 화면 정규 좌표와 대체 편집 평면 높이; 함수: {getCanvas(), getMapControl()}
        동작: 캔버스 기준 정규 좌표가 없으면 null이다. 주석을 포함한 유효 표면 교차 중 월드 좌표 보정을 통과한 첫 위치를 반환한다. 유효한 표면이 없으면 지도 타겟 z 또는 0의 수평 편집 평면과 교차한다. 새 트랙 점 높이를 더하지 않는다.

    #editableTrackingPoint() -> Vector3 | null
        동작: 선택한 키프레임의 시선 좌표가 있으면 반환한다. 키프레임을 선택하지 않은 경우 고정 시선 좌표 또는 null을 반환한다.

    #worldMarkerRadius(point: Vector3) -> number
        의존:
            U3dApp — 지정 시점의 카메라·화면 크기; 함수: {getCamera(), getCanvas()}
            THREE — 월드 반경 계산과 제한; 함수: {getWorldPosition(), distanceTo(), MathUtils.clamp()}
            Web API — 캔버스 높이 조회; 함수: {getBoundingClientRect()}
        동작: 화면 높이는 1 이상으로 두며 정사영은 깊이 1, 원근은 카메라 월드 위치와 지점 사이 거리를 사용한다. 28×깊이/(화면 높이×투영행렬[5] 절댓값)으로 반경을 구한다. 비유한 결과는 4로 대체하고 0.5~24로 제한해 반환한다.

    #importedPointRadius() -> number | null
        의존:
            U3dApp — 편집 카메라 조회; 함수: {getCamera()}
            THREE — 가장 가까운 점 선택; 함수: {getWorldPosition(), distanceToSquared()}
        동작: 불러온 점이 없으면 null을 반환한다. 편집 카메라 위치와의 월드 거리 제곱이 가장 작은 점을 골라 해당 점의 표식 반경 절반을 반환한다.

    #beginTrackingEdit() -> void
        동작: 진행 제스처와 미리보기를 끝내 편집 시점으로 복귀한다. edit 도구로 바꾸며 카메라 이동을 중단한다.

    #pickLookAtKeyframe(progress: number, endProgress?: number) -> void
        의존: Web API — 지정 시작 후 Escape 입력 수신; 함수: {focus()}
        동작:
            시작 진행률이 비유한수이거나 0~1 밖이거나 경로 길이가 1e-6 이하이면 반환한다. 종료 진행률이 주어졌을 때 비유한수이거나 시작보다 크지 않거나 1을 넘으면 반환한다.
            편집 시점으로 복귀하고 시작과 선택적 종료 진행률을 안내와 함께 보관한다. 같은 시작 위치에서 진행 중인 지정을 다시 요청하면 선택을 취소한다. UI 갱신 후 지정을 시작하는 경우에만 preventScroll=true로 입력 영역에 포커스를 옮긴다.

    #selectTrackingPoint(keyframe: CameraTrackLookAtKeyframe | null = null) -> void
        의존: Web API — 이동 취소·삭제 입력 수신; 함수: {focus()}
        동작: 인수의 키프레임이나 고정 지점이 있으면 편집 시점으로 복귀하고 지점 지정을 끈다. 선택 키프레임과 시선 편집 상태를 저장하고 트랙 선택 인덱스와 안내를 비운다. 트랙 선택 색·공유 기즈모를 갱신한다. 키프레임을 선택했으면 해당 진행률로 이동하고 고정 시선을 선택했으면 카메라와 UI를 직접 갱신한다. preventScroll=true로 입력 영역에 포커스를 옮긴다.

    #clearTrackingTarget() -> void
        동작: 진행 드래그를 취소하고 지점 지정과 고정 좌표를 비운다. 선택 키프레임이 없으면 시선 편집 상태도 비운다. 현재 진행률에서 촬영 카메라의 시선을 다시 계산하고 미리보기 중이면 메인 카메라에도 적용한 뒤 UI에 반영한다.

    #editLookAtKeyframe(progress: number) -> void
        동작: 전달한 진행률과 같은 키프레임이 있으면 그 키프레임을 편집 대상으로 선택한다.

    #deleteLookAtKeyframe(progress: number) -> void
        동작: 해당 진행률의 키프레임이 있으면 목록 복사본에서 삭제하고 전환 범위를 갱신한다. 현재 편집 대상이 삭제됐으면 선택을 해제한다. 지점 지정과 안내를 비우고 현재 진행률에서 촬영 카메라·미리보기·UI를 갱신한다.

    #sortedEvents(direction: 1 | -1 = 1) -> Array<U3dAppCameraTrackEvent>
        동작: Map의 등록 레코드 참조를 새 배열에 담아 정방향이면 progress 오름차순, 역방향이면 내림차순으로 안정 정렬한다. 같은 진행률은 등록 순서를 보존한다.

    #emitEventRange(events: Array<U3dAppCameraTrackEvent>, from: number, to: number, includeFrom: boolean, direction: 1 | -1, loopIndex: number, revision: number) -> boolean
        의존:
            UEventDispatcher — 앱에 등록한 camera-track-event 리스너 호출; 함수: {emit()}
        동작:
            재생 방향으로 정렬된 마커를 순회한다. 방향을 기준으로 to를 지나면 종료하며 from의 앞에 있거나 includeFrom이 false이고 from과 같은 마커는 건너뛴다.
            재생 경로가 유효하지 않으면 false를 반환한다. 같은 id의 현재 Map 레코드가 복사본의 레코드와 다르면 삭제·교체된 이전 마커이므로 건너뛴다.
            마커 진행률의 새 월드 위치를 구한다. type·target·id·마커 progress·현재 프레임 끝 playbackProgress·전달받은 loopIndex·data·position·촬영 camera를 가진 payload를 앱 emit에 전달한다.
            콜백 후 재생 경로가 무효이면 false를 반환한다. 목록 처리를 마치면 true이다. 콜백의 this와 같은 마커의 앱 리스너 순서는 상속된 이벤트 디스패처가 정한다.

    #eventTraversalValid(revision: number) -> boolean
        의존: U3dApp — 미리보기 카메라 유지 확인; 함수: {getCamera()}
        동작: 해제되지 않았고 전달받은 revision이 현재 값과 같으며 미리보기의 카메라 참조가 앱 메인 카메라와 같을 때만 true이다. 재생 끝에서 playing이 false가 된 프레임의 마지막 마커도 이 기준으로 알릴 수 있다.

    #emitCrossedEvents(previous: number, loops: number, startPending: boolean, direction: 1 | -1, loopIndex: number, revision: number) -> void
        동작:
            재생 방향으로 정렬한 마커 참조를 한 번 복사하고 빈 목록이면 반환한다. 통과 알림 중 상태를 켜고 finally에서 해제한다.
            0부터 loops까지 순회한다. 첫 구간은 previous부터 시작하고 시작 마커가 준비된 경우에만 해당 위치를 포함한다. 이후 구간은 정방향에서는 0, 역방향에서는 1에서 시작하며 시작 마커를 포함한다. 마지막 구간은 현재 진행률까지, 그 앞 구간은 재생 방향의 끝까지 포함한다. 어느 구간에서든 경로가 무효이면 남은 구간을 중단한다.

    #action(action: string) -> void
        의존:
            U3dApp — 모드 종료; 함수: {setCameraTrackMode()}
            Web API — 삽입 시작 후 키보드 취소; 함수: {focus()}
        동작:
            해제된 제어기는 무동작이다. record이면 녹화 전환을, undo이면 트랙 실행 취소를, apply-point-z-to-all이면 선택 점의 Z 좌표 일괄 적용을 전달하고 즉시 반환한다.
            그 외에는 안내를 비우고 시선 지점 지정을 끈 뒤 진행 중 드래그를 취소한다. close이면 앱 카메라 트랙 모드를 끄고 반환한다.
            draw·edit·navigate·finish이면 미리보기를 종료한다. finish는 edit로, 그 외에는 요청 도구로 바꾸며 화면 이동 외에는 비행을 중단한다.
            insert는 미리보기가 아니고 월드 길이가 1e-6보다 클 때 edit와 삽입 도구 사이를 전환한다. 비행을 중단하고 삽입을 시작하면 preventScroll=true로 입력 영역에 포커스를 옮긴다.
            미리보기가 아닐 때 delete는 선택한 시선 키프레임 또는 고정 시선 지점을 삭제한다. 그 외에는 선택 점을 뺀 배열과 해당 정차를 뺀 배열을 준비한다. 구간은 삭제점 뒤의 속도를 제거하되 끝점 삭제는 마지막 속도를 제거하여 합쳐진 구간에 직전 설정을 보존한다. 새 경로·일정 준비가 성공한 경우에만 복원을 기록하고 점·두 설정 배열을 교체하여 선택 인덱스를 줄이고 적용한다.
            clear는 트랙 점이 있을 때만 현재 점 배열·이벤트 Map·시선 키프레임·진행률의 복원을 한 건 기록한다. 복원 시 시선 키프레임의 전환 범위를 다시 계산한다. 보관 이벤트 뒤에 현재 이벤트를 합쳐 동일 id의 현재 값을 우선하고 두 이벤트 UI 토큰을 증가시키며 복원 진행률이 재생 방향의 시작 위치이면 시작 마커를 준비한다.
            clear는 새 빈 트랙·트랙 점 진행률·구간 속도·정차 배열·선택 없음·진행률과 일정 경과 0으로 바꾼다. 시선 키프레임과 전환 범위, 이벤트 마커를 비우고 고정 시선은 유지한다. 두 이벤트 UI 토큰을 증가시키며 주기 인덱스를 0, 시작 마커 준비를 true로 만들고 트랙을 재구성한다.
            preview는 편집 화면과 촬영 화면을 전환한다. play와 play-reverse는 각각 방향 1과 -1로 재생 상태 변경을 요청한다. stop은 진행률·일정 경과·주기 인덱스를 0으로 바꾸고 정방향과 시작 마커를 준비하며 미리보기를 종료한 뒤 촬영 카메라를 시작점으로 갱신한다.
            최종 점·도구·재생 상태를 편집 화면에 전달하고 앱에 단기 그리기를 요청한다.

    #togglePlayback(direction: 1 | -1) -> void
        동작:
            이전 재생의 마지막 화면 녹화 종료가 예약되어 있으면 현재까지 녹화한 영상을 저장하도록 종료한다.
            재생 경로 revision을 증가시킨다. 같은 방향으로 재생 중이면 재생과 프레임 시각을 비우고 반환한다. 그 외에는 유효한 트랙의 미리보기에 진입한다.
            일정 시각 또는 진행률이 요청 방향의 종료 경계에 있으면 해당 방향의 시작 경계로 옮기고 촬영 카메라를 갱신한다. 경계를 옮겼거나 방향이 바뀌면 이벤트 주기 인덱스를 0으로 바꾸며 진행률이 해당 방향의 시작 위치이면 시작 마커를 준비한다. 방향과 재생 상태를 저장하고 프레임 시각을 비운 뒤 카메라를 적용한다.

    #toggleRecording() -> void
        의존: U3dApp — 영상에 담을 렌더 캔버스 조회; 함수: {getCanvas()}
        동작:
            패널이 없으면 반환한다. 현재 녹화 중이거나 지난 녹화의 종료 예약이 남아 있으면 그 녹화를 종료한다. 녹화 중이었으면 현재 재생 상태를 바꾸지 않고 반환한다. 새 녹화를 시작할 유효 트랙이 없으면 반환한다.
            안내와 시선 지점 지정을 비우고 편집 제스처를 취소한다. 기존 미리보기 여부를 기억하고 미리보기에 진입한다.
            녹화가 시작되었고 재생하지 않던 경우에만 현재 방향으로 재생을 시작한다. 녹화가 시작되지 않았고 이 명령에서 처음 미리보기에 진입했으면 미리보기를 종료한다. 최종 상태를 패널에 전달한다.

    #finishRecordingAfterDraw() -> void
        의존:
            U3dApp — 종료 자세가 그려진 시점 추적; 함수: {setRenderAfter(), removeRenderAfter()}
            THREE — 녹화마다 새 렌더 콜백 키 생성; 함수: {MathUtils.generateUUID()}
            Web API — 캔버스 캡처 대기와 종료 예약; 함수: {window.setTimeout(), window.clearTimeout(), window.requestAnimationFrame(), window.cancelAnimationFrame()}
        동작:
            렌더 후 콜백·프레임 예약·타이머를 해제하는 함수를 저장한다. 렌더링을 기다리는 동안에도 1초 뒤에는 그때까지의 영상으로 녹화를 종료하도록 예약한다.
            렌더 후 콜백에 전달된 카메라가 현재 미리보기 카메라와 일치하면 콜백을 제거한다. 패널의 캔버스 프레임을 요청하고 다음 애니메이션 프레임에서 녹화를 종료한다.

    #stopRecording(save: boolean = true) -> void
        동작:
            마지막 화면을 기다리는 예약 취소 함수가 있으면 실행한 뒤 참조를 비운다.
    #recordTrackUndo(restore: () -> void = () => {}) -> void
        동작: 현재 트랙 선택 인덱스·시선 선택 여부·트랙 점 반경·구간 속도 배열·정차 배열을 보관한다. 생략한 restore는 빈 함수이다. 실행 시 restore를 호출한 뒤 설정 배열·선택·반경을 복원하는 함수를 기록 끝에 넣는다. 시선 선택은 그 시점에도 고정 지점이 있을 때만 되살린다. TRACK_UNDO_LIMIT=50을 넘으면 가장 오래된 기록을 제거한다. 복원 함수는 점·이벤트의 참조를 보존하며 JSON 직렬화를 거치지 않는다.

    #undoTrackEdit() -> boolean
        동작:
            해제되었거나 미리보기 중이면 false이다. 진행 제스처에 트랙·시선 점 참조가 있으면 해당 드래그만 취소하고 기록을 소비하지 않은 채 true를 반환한다.
            마지막 기록이 없으면 false이다. 있으면 기록을 꺼내 남은 제스처를 취소하고 시선 지점 지정과 안내를 비운다. 현재 도구가 draw가 아니면 edit로 바꾼다. 비행을 중단한 뒤 복원 함수를 실행하고 트랙을 재구성하여 true를 반환한다. 앱 구독·일반 이벤트 CRUD·고정 시선·전역 재생 기준과 기본값은 이 함수가 되돌리지 않는다.

    #selectPoint(index: number) -> void
        동작: 미리보기 중이거나 정수 인덱스의 점이 없으면 무동작이다. 유효하면 진행 중 편집과 시선 지점 지정을 취소하고 안내와 시선 지점 선택을 비운 뒤 트랙 선택 인덱스를 저장한다. 삽입 중이면 edit로 바꾸며 인스턴스 선택 색과 기즈모·UI를 갱신한다.

    #setPointCoordinate(axis: string, value: number) -> void
        동작: 미리보기 중이거나 축이 x·y·z가 아니거나 값이 유한수가 아니면 무동작이다. 그 외에는 진행 중 편집을 취소하고 선택 점이 없거나 같은 값이면 반환한다. 시선 지점 지정과 안내를 비우고 삽입 중이면 edit로 바꾼다. 원래 축 값을 복원할 동작을 기록한 뒤 좌표를 바꾸어 트랙을 재구성한다.

    #applyPointZToAll() -> void
        동작:
            미리보기 중이거나 점이 두 개 미만이면 반환한다. 진행 중인 제스처를 취소한 뒤 선택 점의 저장된 Z를 읽는다. 선택 점이 없거나 Z가 유한수가 아니거나 모든 점의 Z가 같으면 반환한다.
            Z가 다른 점의 복제본에만 선택 점의 Z를 적용하여 후보 경로와 재생 일정을 준비한다. 준비에 실패하면 기존 점 좌표와 실행 취소 기록을 유지한다.
            시선 지점 지정과 안내를 비우고 삽입 중이면 edit로 바꾼다. 변경 대상의 기존 Z를 복원하는 실행 취소 기록을 한 건 남긴다. 변경 대상의 원본 점 객체에서 Z만 수정하고 준비한 경로와 일정을 적용한다.

    #setOption(name: string, value: number | boolean | string) -> void
        의존: UInstancedMesh — 트랙 점 인스턴스 크기 갱신; 함수: {updateInstances()}; 속성 쓰기: {boundingSphere}
        동작:
            duration·speed의 유한한 양수 입력은 각각 시간·속도 설정에 전달하고 반환한다. timingMode 선택은 현재 해당 계산값이 유한한 양수이면 그 값을, 아니면 10을 사용하여 해당 기준으로 전환하고 반환한다. 지원하지 않는 timingMode도 상태를 바꾸지 않고 반환한다.
            height는 유한수일 때 저장하여 이후 새 점에 적용한다.
            pointSize는 현재 값과 다른 10~200의 정수일 때만 저장한다. 트랙 점 메시와 기본 반경이 있으면 기본 반경에 새 백분율을 적용해 활성 인스턴스 크기를 갱신하고 boundingSphere를 null로 비운다. 시선 지점의 표시 크기는 이어지는 UI 갱신 과정에서 반영한다.
            lookAtBlendPercent는 현재 값과 다른 5~30의 정수일 때만 저장한다. 기존 시선 키프레임의 직접 전환 범위를 다시 계산하고 현재 진행률의 촬영 자세와 미리보기를 갱신한다.
            loop는 boolean으로 변환하여 저장하고 이벤트 경로 revision을 증가시킨다. smooth는 미리보기가 아니며 값이 달라질 때 새 곡선과 일정을 먼저 준비한다. 준비가 성공할 때만 smooth를 바꿔 적용한다.  최종 상태를 UI에 전달한다.

    #seek(value: number) -> void
        의존: THREE — 진행률 보정; 함수: {MathUtils.clamp()}
        동작:
            유한수가 아니면 무동작이다. 이전 재생의 마지막 화면 녹화 종료가 예약되어 있으면 위치를 바꾸기 전에 녹화를 종료한다.
            시선 지점 지정과 안내를 비우고 eventPositionRevision을 증가시킨다. 0~1로 보정하여 진행률을 저장하고 일정이 있으면 현재 재생 방향에서 해당 위치에 도착하는 시각으로 일정 경과를 옮긴다. 정차 경과는 0부터 다시 시작하며 재생 시각을 비운다. 이벤트 경로 revision을 증가시키고 주기 인덱스를 0으로 바꾸며 진행률이 현재 방향의 시작 위치이면 시작 마커를 준비한다. 촬영 카메라를 갱신하며 미리보기 중이면 메인 카메라에도 반영한 뒤 UI를 갱신한다. seek 자체로 통과 알림을 발생시키지 않는다.

    #focusTrackPoint() -> void
        의존:
            U3dApp — 지도 컨트롤 조회와 화면·데이터 갱신; 함수: {getMapControl(), drawWork(), updateData()}
            UMapControlBase — 현재 방위각·각도 고정을 적용하고 직교 투영의 시야 크기를 맞추는 즉시 지도 이동; 함수: {getAzimuthalAngle(), _setMapRegionView()}; 속성 읽기: {minPolarAngle, maxPolarAngle}
            UMathEngine — 선택 점의 위도 기준 높이 단위 환산; 함수: {getRealScaleAtGoogle()}
            THREE — 기울기 환산과 편집 카메라 좌표 생성; 함수: {MathUtils.degToRad()}; 생성자: {new Vector3()}
        동작:
            선택 인덱스의 트랙 점을 조회한다. 해제·미리보기 중이거나 선택 점이 없으면 반환한다. 앱·컨트롤 이동을 중단하고 그 과정에서 해제·미리보기 진입 또는 선택 점 변경이 생겼으면 반환한다.
            실제 100m를 선택 점의 위도에 맞춰 월드 단위 높이로 환산한다. 극각 제한의 두 값이 같으면 수평 이동량을 0으로 두고 지도 컨트롤의 고정 각도를 적용한다. 그 외에는 환산 높이와 수직 기준 20도의 탄젠트로 수평 거리를 구하고 현재 방위각을 적용해 카메라의 X·Y를 결정한다.
            산출한 수평 좌표와 선택 점 높이에 환산 높이를 더한 Z를 지도 카메라 위치로 사용한다. 선택 점을 타깃으로 지정하여 즉시 반영한다.
            시점 갱신 중 모드가 해제되었으면 반환한다. 유지되었으면 화면 그리기와 데이터 갱신을 요청한다.

    #pointerDown(event: PointerEvent) -> void
        의존: Web API — 전용 선택·삽입 입력의 포커스와 포인터 수명; 함수: {preventDefault(), focus(), setPointerCapture()}
        동작:
            왼쪽 버튼이 아니거나 미리보기·다른 제스처가 진행 중이면 무동작이다. 일반 점 편집이면 드래그 시작 판정에 넘긴다. 시선 지점 지정이나 삽입 중이면 기본 동작을 막고 입력 영역에 포커스를 준다.
            시선 키프레임 지정 중이면 장면 표면 또는 편집 평면에서 유한한 위치를 찾는다. 성공하면 시작과 선택적 종료 진행률을 목표 좌표와 함께 보관하고 같은 시작 진행률의 기존 키프레임을 교체한다. 시작 진행률 순서로 정렬한 목록에서 전환 범위를 재구성하고 지정한 키프레임을 편집 대상으로 선택한다. 실패·예외이면 기존 지점을 유지하고 재선택 안내를 UI에 반영한다.
            insert 입력은 포인터 ID와 시작 화면 위치를 저장하고 캡처한다.

    #startEditDrag(event: PointerEvent) -> void
        의존:
            TransformControls — 공유 월드 축·평면 핸들 선택과 이동 시작; 함수: {pointerHover(), pointerDown(), updateMatrixWorld()}; 속성 읽기: {enabled, axis}
            Web API — 편집 입력의 소유와 앱 전파 차단; 함수: {preventDefault(), stopPropagation(), setPointerCapture()}
        동작:
            시선 구체와 트랙 점 중 기존 적중 규칙에서 가장 가까운 표시가 있는지 확인한다. 두 표시가 없으면 공유 기즈모의 활성 축·평면 핸들을 확인한다. 두 조건 모두 빗나가면 지도 컨트롤에 입력을 전달한다.
            대상이 있으면 기본 동작과 상위 전파를 막고 카메라 비행·관성을 중단한다. 구체를 맞혔으면 해당 좌표를 선택하고 편집 영역에 포커스를 준다. 포인터 ID·정확한 점 참조·원래 좌표·기즈모 여부를 보관하고 컨트롤을 중단한다. 기즈모를 맞혔으면 기즈모 드래그를 시작한 뒤 해당 포인터를 캡처한다.

    #pointerMove(event: PointerEvent) -> void
        의존:
            TransformControls — 핸들 강조와 축 이동 계산; 함수: {pointerHover(), pointerMove()}; 속성 읽기: {enabled}
            U3dApp — 핸들 강조 그리기; 함수: {drawWork()}
        동작:
            edit가 아니거나 미리보기 중이면 무동작이다. 제스처가 없으면 기즈모를 동기화하고 유효한 포인터와 활성 기즈모에 hover를 전달하여 핸들 강조를 그린 뒤 반환한다.
            제스처의 포인터가 다르면 무동작이다. 기즈모 제스처이면 button=-1의 유효 포인터로 컨트롤 이동 계산을 실행하고 반환한다.
            그 외에는 저장한 점 참조가 있을 때 원래 z를 유지하는 수평 평면과 교차하여 유효한 위치를 해당 점의 이동 처리에 전달한다.

    #pointerUp(event: PointerEvent) -> void
        의존:
            Web API — 포인터 해제; 함수: {hasPointerCapture(), releasePointerCapture()}
            TransformControls — 완료된 기즈모 이동 종결; 함수: {pointerUp()}
        동작:
            현재 제스처와 포인터 ID가 다르면 반환한다. 같은 포인터이면 제스처를 먼저 비우고 기즈모 이동은 pointerUp(null)로 종결한 뒤 캡처를 해제한다.
            현재 도구와 선택 상태에 따라 카메라 컨트롤을 복원한다.
            완료된 제스처의 점이 현재 트랙에 포함되고 원래 좌표와 달라졌으면 원래 좌표로 돌아갈 복원을 한 건 기록하고 UI를 갱신한다. 직접 이동과 기즈모 이동 모두 같은 기준이며 시선 지점·변경 없는 드래그는 기록하지 않는다.
            insert 도구이며 시작 위치에서 6픽셀 이하로 움직였으면 중간 점 삽입으로 전달한다.

    #addDrawPoint(event: PointerEvent) -> void
        의존:
            U3dApp — 장면 선택 위치와 편집 기준 높이; 함수: {closestPointAtPixel(), getMapControl()}
            THREE — 새 트랙 점 구성; 생성자: {new Vector3()}
        동작:
            화면 위치를 캔버스 기준 정규 좌표로 바꾸어 지형·모델의 최근접 교차점을 구한다. 캔버스 크기가 없으면 무동작이다. 교차점이 없으면 지도 타겟 z 또는 0 높이의 수평 평면에서 대체 위치를 구한다. 둘 다 없으면 선택 가능한 위치 안내를 표시한다.
            선택 위치의 z에 새 점 높이를 더한다. 직전 점과 거리 제곱이 1e-8 미만이면 추가하지 않고, 그 외에는 새 점 추가 처리에 배열 끝 인덱스를 전달한다.

    #insertTrackPoint(event: PointerEvent) -> void
        의존: THREE — 원래 제어점 구간과 인접 좌표 판별; 함수: {getCurveLengths(), getUtoTmapping(), distanceToSquared()}
        동작:
            클릭 광선이 기존의 보이는 트랙 구체를 맞히면 점 사이 선을 선택하라는 안내만 반영한다. 그 외에는 삽입용 화면 진행률을 찾고 범위 밖이면 선 가까이를 클릭하라는 안내를 반영한다.
            CurvePath는 진행률×월드 길이와 누적 구간 길이로 구간을 고른다. CatmullRom은 호 길이 진행률을 getUtoTmapping으로 곡선 매개변수로 되돌려 제어점 구간을 고른다. curvePointIndices로 중복 제거 이전의 뒤 제어점 인덱스를 찾는다.
            해당 진행률의 월드 위치와 양쪽 원래 제어점의 거리 제곱 중 하나라도 1e-8 이하이면 삽입을 거부하고 안내만 반영한다. 그 외에는 그 인덱스 앞에 점 추가를 요청한다. 성공한 추가 처리에서 edit 도구로 돌아간다. 장면 표면·높이 옵션은 적용하지 않는다.

    #addTrackPoint(point: Vector3, index: number) -> void
        동작:
            점·구간 속도·정차 배열을 복사해 새 점을 넣는다. 중간 삽입은 직전 속도 설정을 새 뒤 구간에도 복제하고 끝 추가는 새 구간을 null로 두며 새 정차는 0이다. 경로와 일정을 먼저 준비하고 실패하면 기존 배열·기록·도구를 유지한다.
            성공하면 새 점을 지울 복원을 기록하고 점·두 설정 배열을 교체한다. 삽입 도구는 edit로 바꾸고 안내·시선 선택을 비워 새 점을 선택한 뒤 준비한 path·일정으로 트랙을 재구성한다.

    #prepareEditedPath(points: Array<Vector3>, segmentSpeeds: Array<number | null>, pointStops: Array<number>, smooth: boolean = this.#smooth) -> {path: UCameraTrackModePath, profile: UCameraTrackModeMotionProfile | null} | null
        동작: 새 점·곡선 설정으로 path와 일정을 상태 변경 전에 계산하여 반환한다. RangeError는 안내에 반영한 뒤 null을 반환하고 그 외 오류는 전달한다.

    #cancelGesture() -> void
        의존:
            Web API — 진행 중 포인터 캡처 해제; 함수: {hasPointerCapture(), releasePointerCapture()}
            TransformControls — 취소된 기즈모 이동 종결; 함수: {pointerUp()}
        동작: 그리기 클릭 후보를 비운다. 편집 제스처가 있으면 제스처를 먼저 비우고 기즈모 이동은 pointerUp(null)로 끝낸다. 저장한 정확한 점 참조가 있으면 이동 처리를 통해 원래 좌표로 복원하고 남은 포인터 캡처를 해제한다. 현재 도구와 선택 상태에 따라 카메라 컨트롤을 복원한다. 취소 자체로 실행 취소 기록은 만들지 않는다.

    #moveEditPoint(point: Vector3, value: Vector3Like) -> void
        동작: value의 x·y·z가 유한하지 않으면 무동작이다. 그 외에는 해당 점에 위치를 복사한다. 점이 편집 중인 시선 지점이면 카메라와 UI를 갱신한다. 트랙 점은 경로를 재구성한다.

    #onPlane(event: PointerEvent, z: number) -> Vector3 | null
        의존:
            U3dApp — 편집 카메라·캔버스 조회; 함수: {getCamera(), getCanvas()}
            THREE — 지정 높이 평면 교차; 생성자: {new Vector2(), new Vector3()}; 함수: {updateMatrixWorld(), setFromCamera(), intersectPlane()}
            Web API — 캔버스 화면 크기; 함수: {getBoundingClientRect()}
        동작: 캔버스 크기가 없으면 null이다. 화면 좌표를 정규 좌표로 바꿔 편집 카메라 광선을 만들고 z 높이의 수평 평면과 교차하는 새 좌표 또는 null을 반환한다.

    #hitEditMarker(event: PointerEvent) -> 'tracking' | number | null
        의존:
            U3dApp — 편집 카메라·캔버스; 함수: {getCamera(), getCanvas()}
            THREE — 실제 구체·인스턴스 교차와 표면 앞뒤 비교; 생성자: {new Vector2()}; 함수: {updateMatrixWorld(), updateWorldMatrix(), setFromCamera(), intersectObjects(), project(), distanceTo()}
        동작:
            정규 포인터 좌표가 없거나 표시 중인 시선 구체·트랙 점 메시가 모두 없으면 null이다. 카메라·각 메시의 월드 행렬을 갱신하여 포인터 광선으로 함께 교차한다.
            시선 구체 교차는 tracking, 트랙 메시 교차는 현재 점이 존재하는 instanceId로 구분한다. Mesh2 좌표를 포함한 월드 교차점과 투영 깊이 -1~1을 확인하고 원시 hit.distance 대신 광선 원점에서 월드 거리로 가장 가까운 표식을 고른다. 유효한 교차가 없으면 null이다.
            주석과 자체 편집 표식을 제외한 유효 표면에서 교차 face에 맞는 material을 고른다. 표시 중이고 depthWrite가 켜졌으며 transparent와 opacity<1을 동시에 만족하지 않는 표면만 가림으로 검사한다. 월드 교차점이 카메라 near 뒤이며 광선 원점에서 선택 표식보다 가까우면 null, 그 외에는 tracking 또는 트랙 인덱스를 반환한다.

    #hitTrack(event: PointerEvent) -> number | null
        의존:
            U3dApp — 편집 카메라와 캔버스 화면 범위; 함수: {getCamera(), getCanvas()}
            THREE — 트랙 표본의 화면 투영과 선분 보간; 함수: {updateMatrixWorld(), applyMatrix4(), project(), MathUtils.clamp(), MathUtils.lerp()}
            Web API — 화면 경계 조회; 함수: {getBoundingClientRect()}
        동작:
            곡선이 없거나 월드 길이가 1e-6 이하이면 null이다. 거리 표의 각 진행률 위치를 화면 좌표로 투영하고 뷰 행렬로 카메라 앞 깊이를 구한다.
            두 끝점의 투영 깊이가 -1~1이고 투영 xy가 유한한 인접 선분만 사용한다. 클릭 위치를 선분에 수직 투영한 비율을 0~1로 제한하고 12픽셀 이내의 가장 가까운 선분을 고른다.
            원근 카메라이고 양 끝의 뷰 깊이가 양수이면 화면 비율 f를 f×앞 깊이/lerp(뒤 깊이, 앞 깊이, f)로 보정한다. 이 월드 선분 비율로 진행률과 깊이를 보간하며 화면 거리가 같으면 앞쪽 구간을 우선한다. 일치하는 선분이 없으면 null이다.

    #motionProfileForPath(path: UCameraTrackModePath, segmentSpeeds: Array<number | null> = this.#segmentSpeeds, pointStops: Array<number> = this.#pointStops) -> UCameraTrackModeMotionProfile | null
        동작: speed 기준은 지정 기본 속도, duration 기준은 새 path 거리/기본 이동 시간을 사용한다. 새 path의 원본 점 진행률·누적 거리 콜백과 설정 배열로 일정을 만들어 반환한다.

    #rebuild(path: UCameraTrackModePath = UCameraTrackMode.#makePath(this.#points, this.#smooth, this.#distanceBetweenMeters), preparedProfile: UCameraTrackModeMotionProfile | null | undefined = undefined) -> void
        의존:
            THREE — 렌더 자료 구성; 생성자: {new BufferGeometry()}; 함수: {getSpacedPoints(), setFromPoints(), dispose()}
            U3dApp — 편집 표시 그리기; 함수: {drawWork()}
        동작:
            path를 생략했으면 현재 점·곡선 설정·거리 함수로 새 path를 계산한다. preparedProfile이 undefined이면 새 path로 일정을 계산하고 null 또는 일정이 제공되었으면 그대로 사용한다. 계산이 끝나면 그룹 원점·곡선·월드 길이·실제 거리·거리 표본·원래 제어점 인덱스 대응·점별 진행률과 곡선 되돌림 위치를 갱신한다. 삽입 중에 길이가 1e-6 이하가 되면 edit로 돌아가고 선택 기준의 시간·평균 속도를 갱신한다.
            CatmullRom 곡선이면 곡선 제어점 수의 32배를 32~2048 구간으로 제한한 개수의 균등 간격 점을 구한다. CurvePath 또는 경로가 없으면 path의 상대 점을 그대로 써 직선 트랙의 모서리를 보존한다. 이전 선 geometry를 해제·교체하고 길이가 있을 때만 표시한다.
            준비한 path로 트랙 점 인스턴스를 갱신하고 선택 색·공유 기즈모를 맞춘다. 촬영 카메라와 UI를 갱신하고 앱에 단기 그리기를 요청한다.

    #updateCurveReversals(path: UCameraTrackModePath) -> void
        의존: THREE — 제어 구간의 방향 계산; 생성자: {new Vector3()}; 함수: {subVectors(), normalize(), dot()}
        동작: 되돌림 목록을 비운다. CatmullRom 경로의 양 끝을 제외한 각 제어점에서 이전 구간과 다음 구간의 단위 방향을 구한다. 두 단위 방향의 내적이 CURVE_REVERSAL_DOT(-0.999) 이하이면 대응하는 원본 제어점의 진행률을 목록에 기록한다.

    #syncTrackPointMesh(path: UCameraTrackModePath) -> void
        의존: UInstancedMesh — 점 배열에 맞는 활성 슬롯·변환 갱신; 함수: {setActiveAndVisibilityAt(), setInstancesArrayCount(), addInstance(), updateInstances()}; 속성 읽기: {instancesCount}; 속성 쓰기: {boundingSphere}
        동작:
            이전 활성 수는 instancesCount로 읽고 새 수는 path.local 길이로 정한다. 줄어든 뒤쪽 id를 비활성화하고 배열 범위를 새 수로 맞춘 뒤 늘어난 id는 기본 청록색으로 명시적으로 addInstance한다. 활성 id는 점 배열과 같은 0부터의 연속 범위를 유지하며 렌더 개수 count를 기준으로 삼지 않는다.
            메시 월드 위치를 path.origin에 맞추고 미리보기가 아니며 점이 있을 때만 표시한다. 빈 트랙이면 공통 반경을 null로 비우고 반환한다.
            기본 반경이 null일 때만 첫 점의 현재 프레이밍 반경 절반으로 확정한다. 모든 활성 인스턴스의 위치를 local[id], 배율을 기본 반경에 포인트 크기의 백분율을 적용한 값으로 갱신하며 boundingSphere를 null로 비워 이후 최신 범위를 계산하게 한다. 점 이동·줌에서는 확정한 기본 반경을 유지한다.

    #updateSelection() -> void
        의존:
            UInstancedMesh — 선택 인스턴스의 개별 색상; 함수: {setColorAt()}
            U3dApp — 선택 표시 변경 후 그리기 요청; 함수: {drawWork()}
        동작: 현재 선택 인덱스가 마지막 색상 인덱스와 다르면 존재하는 이전 점은 TRACK_POINT_COLOR(0x00a9bd), 현재 점은 SELECTED_TRACK_POINT_COLOR(0x9cf5fc)로 바꾸고 마지막 인덱스를 저장한다. 공유 기즈모를 동기화하고 앱에 단기 그리기를 요청한다.

    #updateCamera() -> void
        의존:
            THREE — 카메라 자세와 행렬; 함수: {updateMatrixWorld(), MathUtils.degToRad()}
            U3dApp — 카메라 외형의 표시 배율; 함수: {getCamera(), getCanvas()}
            Web API — 캔버스 화면 높이; 함수: {getBoundingClientRect()}
        동작:
            트랙 점이 없으면 카메라 외형을 숨기고 반환한다. 곡선이 있고 월드 길이가 1e-6보다 크면 현재 진행률의 월드 위치로 촬영 카메라를 옮기며 그 외에는 첫 점으로 옮긴다.
            로컬 위치 이동량이 있으면 이동 전 자세를 구하고, 설정된 로컬 회전을 포함한 방향으로 이동 벡터를 월드 좌표로 바꾼다. 월드 기준이면 설정한 벡터를 그대로 더한다. 이동한 위치에서 현재 진행률의 자세를 다시 구하고 로컬 XYZ 회전 오프셋을 합성한다.
            카메라 행렬을 갱신하고 카메라 외형의 원점 상대 위치·자세를 복사한다. 메인 카메라의 직교 표시 높이 또는 촬영 카메라까지 거리·화각에서 원근 표시 높이를 구한다. 표시 높이를 1 이상인 캔버스 높이로 나누고 14를 곱한 배율을 0.01보다 작지 않게 적용한다.

    #addPositionOffset(position: Vector3, baseRotation: Quaternion) -> void
        동작: 월드 기준은 position에 위치 오프셋을 그대로 더한다. 로컬 기준은 이동 전 baseRotation에 로컬 회전 오프셋을 합성해 위치 오프셋을 월드 벡터로 변환하고 position에 더한다.

    #setLookAtKeyframes(keyframes: Array<CameraTrackLookAtKeyframe>) -> void
        동작:
            시작 진행률로 정렬된 키프레임을 보관하고 이전 전환 범위를 비운다. 종료 진행률이 있는 구간과 그 경계들을 모은다. 구간이 둘 미만이면 반환한다.
            경계를 진행률 순으로 순회한다. 그 위치에서 시작하는 구간을 후보에 추가하고 마지막 후보가 이미 종료되었으면 아직 유효한 후보가 나오거나 빌 때까지 제거한다. 마지막 후보가 바뀌면 이전 대상이 실제로 적용된 범위를 보관한다.
            실제 적용 범위를 앞에서부터 한 쌍씩 비교한다. 빈 간격이 LOOK_AT_MAX_DIRECT_GAP(0.1)과 설정한 전환 길이 비율 중 작은 값보다 크면 직접 전환을 추가하지 않는다. 그 외에는 두 범위 사이를 전부 사용하고 설정한 길이 비율에서 빈 간격을 뺀 값의 절반씩을 양쪽 범위에 배정한다. 각 안쪽 전환 길이는 해당 적용 범위의 절반을 넘지 않는다. 두 대상의 키프레임 참조와 계산한 전환 범위를 보관한다.

    #orientAtProgress(hasPath: boolean, quaternion: Quaternion, applyPositionOffset: boolean) -> void
        의존: THREE — 구간 전환 가중치와 구면 보간; 함수: {MathUtils.smoothstep(), copy(), slerp()}
        동작:
            유효 경로의 현재 진행률이 양의 길이를 가진 직접 전환 범위에 포함되면 전환 시작과 끝에서 각 목표를 향하는 자세를 구한다. 두 자세를 구할 수 있으면 범위 안의 비율 t를 구하고 고정한 양끝 자세를 smoothstep(t, 0, 1)의 가중치로 최단 경로 보간한다.
            두 경계 자세를 구한 경우 t가 0.5 이하면 시작 목표를, 그보다 크면 끝 목표를 선택한다. 선택한 경계에서의 목표 자세를 기준으로 현재 카메라 위치의 목표 자세에 대한 보정을 적용한 뒤 반환한다. 보정의 기본 가중치는 smoothstep(|2t-1|, 0, 1)이므로 중앙에서 0, 양끝에서 1이다.
            시작 진행률 순서로 조회하여 현재 진행률을 포함하는 구간 중 시작이 가장 늦은 구간과 현재 진행률 전후의 가장 가까운 시선 지점을 찾는다. 현재 위치 밖의 이전 구간은 가장 늦게 끝난 구간을 선택하며 종료가 같으면 더 늦게 시작한 구간을 선택한다. 다음 구간은 현재 진행률 이후에 가장 먼저 시작하는 구간을 선택한다.
            유효 경로가 있고 선택한 구간의 목표 좌표를 향하는 자세를 현재 카메라 위치에서 구할 수 있으면 그 자세를 사용하고 반환한다.
            시선 지점이나 고정 시선, 경로로 기본 자세를 정한다. 유효 경로가 없거나 현재 위치를 포함하는 구간이 있거나 인접 구간이 없으면 기본 자세를 유지한다.
            앞뒤 구간 경계 중 현재 위치와 더 가까운 쪽을 선택한다. 거리가 같으면 앞 구간을 선택한다. 반대편에 구간이 있으면 빈 간격의 절반을 전환 폭의 한도로 사용하고, 없으면 해당 트랙 끝까지의 간격을 사용한다. 전환 폭은 이 한도와 설정한 전환 길이 비율 중 작은 값이다.
            경계까지의 거리가 전환 폭보다 작으면 1에서 거리의 smoothstep을 빼서 가중치를 구한다. 앞뒤 시선 지점 중 경계까지의 거리가 전환 폭과 설정한 전환 길이 비율의 합보다 작은 지점이 없고 고정 시선도 없으면, 구간 경계에서 정한 보정 회전과 목표 추적 보정을 현재 경로 자세에 적용한다. 그 외에는 현재 카메라 위치에서 인접 구간의 목표 자세를 구할 수 있을 때 기본 자세와 목표 자세 사이를 slerp로 보간한다.

    #orientPointOrPath(hasPath: boolean, quaternion: Quaternion, applyPositionOffset: boolean, previous: CameraTrackLookAtKeyframe | undefined, next: CameraTrackLookAtKeyframe | undefined) -> void
        의존: THREE — 지점 시선 전환 가중치 계산; 함수: {MathUtils.smoothstep()}
        동작:
            시선 지점이 없으면 현재 카메라 위치에서 고정 시선 회전을 구한다. 고정 시선이 없거나 회전을 구할 수 없으면 유효 경로의 현재 진행률 자세를 사용한다.
            경로가 없으면 현재 진행률 이상인 첫 시선 지점을, 없으면 마지막 시선 지점을 대상으로 현재 카메라 위치에서 자세를 구하고 반환한다.
            경로가 있으면 기본 경로 자세를 구하고 현재 진행률에 가장 가까운 시선 지점을 선택한다. 앞뒤 시선 지점과의 거리가 같으면 뒤 지점을 사용한다.
            시선 지점 위치 자체에서는 가중치가 1이다. 그 외에는 현재 진행률 쪽의 인접 시선 지점과의 간격 절반을 한도로 쓴다. 해당 방향에 이웃이 없으면 트랙 시작 또는 끝까지 남은 진행률 차이를 한도로 쓴다. 이 한도와 설정한 전환 길이 비율 중 작은 값을 전환 폭으로 정한다. 시선 지점까지의 진행률 차이가 전환 폭 이상이면 경로 자세를 유지하고, 전환 폭 안에서는 1에서 진행률 차이의 smoothstep을 빼서 가중치를 구한다.
            현재 경로 자세에 선택한 시선 지점의 보정 회전을 가중치와 위치 오프셋 반영 여부에 따라 적용한다.

    #applyLookAtKeyframe(referenceProgress: number, target: Vector3, weight: number, applyPositionOffset: boolean, quaternion: Quaternion, followTarget: boolean = false) -> void
        의존: THREE — 기준 진행률의 상대 회전 적용; 함수: {invert(), premultiply(), identity(), slerp(), multiply(), copy()}
        동작:
            기준 진행률에서 목표 자세를 구한다. 자세를 구할 수 없으면 현재 경로 자세를 유지한다.
            기준 진행률의 경로 자세를 구하고 그 역회전을 목표 자세에 앞서 곱해 상대 회전을 구한다. followTarget이 참이면 기준점의 상대 회전을 현재 경로 자세에 전부 적용했을 자세를 참조로 보관한다.
            단위 회전에서 상대 회전까지 weight로 slerp한 뒤 현재 경로 자세에 곱한다. followTarget이 참이면 보관한 참조에 대해 현재 목표 자세의 움직임을 같은 weight로 반영한다.

    #applyLookAtMotion(target: Vector3, referenceRotation: Quaternion, weight: number, quaternion: Quaternion) -> void
        의존: THREE — 추적 보정 감쇠와 상대 회전 합성; 함수: {dot(), MathUtils.smoothstep(), invert(), premultiply(), identity(), slerp(), multiply()}
        동작:
            가중치가 0 이하이거나 현재 카메라 위치에서 목표 자세를 구할 수 없으면 보정을 생략한다.
            참조 자세와 현재 목표 자세의 quaternion 내적 절댓값에 대해 smoothstep의 하한을 0, 상한을 0.5로 계산하고 결과를 가중치에 곱한다. 회전차가 180도에 가까울수록 보정 비중을 줄인다.
            참조 자세의 역회전을 현재 목표 자세에 앞서 곱해 상대 회전을 구한다. 단위 회전에서 상대 회전까지 감쇠한 가중치로 slerp한 뒤 현재 전환 자세에 곱한다. referenceRotation은 역회전과 보간 계산에 재사용한다.

    #sampleLookAtRotation(progress: number, target: Vector3, applyPositionOffset: boolean, rotation: Quaternion) -> boolean
        동작:
            지정한 진행률의 경로 위치를 구한다. 위치 오프셋을 반영할 때 로컬 기준이면 이동 전 목표 자세를 사용하고 목표 자세를 구할 수 없으면 경로 자세를 사용한다. 월드 기준이면 월드 이동량을 사용한다.
            최종 위치에서 목표 자세를 rotation에 기록할 수 있는지 반환한다.

    #lookAtRotation(position: Vector3, target: Vector3, rotation: Quaternion) -> boolean
        의존: THREE — 월드 좌표와 카메라 up을 사용한 시선 자세; 함수: {distanceToSquared(), lookAt(), setFromRotationMatrix()}
        동작: 카메라와 시선 좌표 사이 거리 제곱이 유한하며 1e-12보다 크면 카메라 up 기준의 시선 회전을 rotation에 쓰고 true를 반환한다. 거리가 너무 작거나 유한하지 않으면 false를 반환한다.

    #orientAlongPath(progress: number, quaternion: Quaternion) -> void
        의존: THREE — 직선 경로의 구간과 회전 보간; 함수: {getCurveLengths(), getTangent(), MathUtils.smoothstep(), slerp()}
        동작:
            경로가 CurvePath가 아니면 곡선 회전 보간에 경로·진행률·결과 quaternion을 전달하고 반환한다.
            누적 월드 구간 길이와 진행률×전체 길이로 현재 선분을 찾는다. 현재 선분의 앞·뒤 경계 중 더 가까운 코너를 선택하며 거리가 같으면 뒤 코너를 사용한다.
            코너 양쪽 선분이 있으면 전체 길이×TURN_RADIUS(0.06)와 두 인접 길이의 절반 중 가장 작은 값을 회전 반경으로 정한다. 코너로부터의 절대 거리가 반경보다 작으면 두 선분 접선을 기존 up 기준 자세로 계산하고 smoothstep(-반경~반경) 비율로 다음 자세까지 slerp한 뒤 반환한다. 회전 반경은 인접 코너끼리 겹치지 않는다.
            그 외에는 현재 선분 접선의 자세를 그대로 적용한다. 진행률만 사용하므로 탐색 순서·프레임 간 시간에 의존하지 않으며 열린 경로의 끝과 시작을 보간하지 않는다.

    #orientAlongCurve(path: CatmullRomCurve3, progress: number, quaternion: Quaternion) -> void
        의존: THREE — 호 길이 접선과 곡선 자세 보간; 함수: {getTangentAt(), lengthSq(), getPointAt(), MathUtils.clamp(), MathUtils.smoothstep(), copy(), slerp()}
        동작:
            구획 수 CURVE_ROTATION_DIVISIONS는 ceil(1/TURN_RADIUS)=17이다. 가장 가까운 되돌림과의 진행률 차가 한 구획 이내이거나 현재 접선 길이 제곱이 비유한수 또는 0이면 완화 자세를 쓴다. 접선이 유효하고 되돌림이 없거나 두 구획 이상 떨어져 있으면 현재 접선 자세를 즉시 적용한다. 그 사이에서는 smoothstep으로 완화 자세의 비중을 줄인다.
            완화가 필요하면 진행률×구획 수에서 마지막을 16으로 제한한 구획과 내부 비율을 정한다.
            현재 구획 앞 하나부터 뒤 두 개까지 네 균일 진행률을 0~1로 제한하여 접선을 구한다. 접선 길이 제곱이 0이면 최대 0.001 뒤 위치와 그보다 0.001 앞 위치의 차로 대체한다. 네 방향을 기존 up 기준 quaternion으로 바꾼다.
            내부 비율 f에 대해 인접 세 쌍을 (f+2)/3·(f+1)/3·f/3로, 남은 두 쌍을 (f+1)/2·f/2로 순서대로 slerp한다. 남은 첫 자세에서 둘째 자세까지 f로 slerp한 결과를 완화 자세로 쓴다.
            완화 자세의 비중이 1이면 완화 자세를 복사하고, 그 사이면 현재 접선 자세에서 완화 자세까지 해당 비중으로 slerp한다.

    #setDirectionRotation(direction: Vector3, quaternion: Quaternion) -> void
        의존: THREE — 로컬 방향의 기존 up 기준 자세; 함수: {lookAt(), setFromRotationMatrix()}
        동작: 영벡터 원점에서 direction을 바라보고 현재 촬영 카메라 up을 사용하는 회전 행렬을 만든 뒤 전달받은 quaternion에 그 자세를 반영한다. 로컬 방향으로 계산하여 큰 좌표에서도 방향 정밀도를 유지한다.

    #syncCamera() -> void
        의존: U3dApp — 최신 메인 카메라 조회; 함수: {getCamera()}
        동작:
            메인 카메라와 촬영 카메라의 type이 다르면 메인 카메라를 새로 복제하고 CameraTrackCamera 이름을 지정하여 트랙 위치·자세를 반영한다.
            메인 카메라에 존재하는 near·far·zoom·fov·aspect·left·right·top·bottom·filmGauge·filmOffset을 촬영 카메라에 복사하고 투영행렬과 역투영행렬을 복사한다.

    _getCamera() -> PerspectiveCamera | OrthographicCamera
        동작: 최신 메인 투영 속성을 반영한 뒤 촬영 카메라를 반환한다.

    #canPreview() -> boolean
        동작: 곡선이 있고 월드 길이가 1e-6보다 크며, duration 기준이거나 실제 거리가 1e-6보다 크면 true를 반환한다. 그 외에는 false를 반환한다.

    #enterPreview() -> boolean
        의존: U3dApp — 편집 시점 보관; 함수: {getCamera(), getMapControl()}
        동작:
            미리보기가 가능한 트랙이 아니면 서로 다른 두 점 이상이 필요하다는 안내를 저장하고 false를 반환한다. 유효한 트랙이 이미 미리보기 중이면 true이다.
            진입할 때 삽입 중이면 edit로 돌아간다. 비행을 중단하고 현재 메인 카메라 참조·위치·자세·위쪽 방향과 지도 타겟을 보관한다. 컨트롤을 막고 트랙 그룹·트랙 점 인스턴스·시선 구체를 숨긴 후 촬영 위치·자세를 메인 카메라에 적용하여 true를 반환한다.

    _resetClock() -> void
        동작: 진행률·재생 여부를 유지하면서 이전 재생 시각을 null로 비운다. 앱의 렌더 중지·재개 사이 시간을 다음 이동량에 합산하지 않게 한다.

    #applyCamera() -> void
        의존:
            U3dApp — 촬영 자세 반영과 지도 갱신; 함수: {getCamera(), getMapControl(), drawWork(), updateData()}
            THREE — 카메라 행렬·시선; 함수: {updateMatrixWorld(), getWorldDirection()}
        동작: 미리보기가 없거나 메인 카메라가 보관한 참조와 다르면 무동작이다. 같은 카메라이면 촬영 카메라의 위치·자세·위쪽 방향을 메인 카메라에 복사하고 행렬을 갱신한다. 지도 타겟은 그 시선 앞 max(1, 트랙 길이/100) 위치로 정하며 그리기와 데이터 갱신을 요청한다.

    #leavePreview() -> void
        의존:
            U3dApp — 편집 시점 복원과 지도 갱신; 함수: {getCamera(), getMapControl(), drawWork(), updateData()}
            THREE — 복원한 카메라 행렬 반영; 함수: {updateMatrixWorld()}
        동작:
            편집 카메라를 복원하기 전에 녹화를 종료한다. 모드가 해제되는 경우 마지막 화면 녹화 종료가 이미 예약되었으면 저장을 요청하고 그렇지 않으면 새 저장을 요청하지 않는다.
            이벤트 경로 revision을 증가시키고 재생과 시각을 비운다. 보관한 편집 시점이 없으면 반환하고 있으면 미리보기 참조를 비운다.
            현재 메인 카메라가 보관한 객체와 같을 때만 그 카메라 위치·자세·위쪽 방향과 지도 타겟을 복원한다. 트랙 그룹을 다시 보이고 트랙 점이 있을 때 인스턴스 메시도 보이며 시선 구체의 편집 표시를 동기화한다. 현재 도구에 맞춰 컨트롤을 설정한 뒤 그리기와 데이터 갱신을 요청한다.

    _update(time: number) -> void
        의존: U3dApp — 앱 카메라 교체 확인; 함수: {getCamera()}
        동작:
            해제되었거나 통과 알림 중이면 무동작이다. 미리보기 중 메인 카메라 참조가 바뀌면 종료하고 안내를 반영한다. 최신 투영을 동기화한다.
            재생 중이며 문서가 보이면 방향·이전 진행률·회차·시작 준비를 보관한다. 이전 시각이 있으면 음수가 아닌 시간 차이를 초로 구해 방향 값 1 또는 -1을 곱한다. 일정이 있으면 부호를 반영한 일정 시각을 일정 전체 시간으로 나눈다. 없으면 duration 진행률 또는 speed 누적 거리로 다음 주기 비율을 구한다.
            반복이면 정방향의 1 경계와 역방향의 0 경계를 포함해 완료 주기 수를 계산한다. 비율이 비유한수이거나 완료 주기 수·누적 회차가 안전 정수가 아니면 위치·이벤트 확정 전에 재생·시각을 비우고 녹화를 종료한다. UI 갱신 후 RangeError를 던진다. 유효하면 완료 주기 수를 누적 회차에 더하고 비반복이면 진행 방향의 끝에서 멈춘다.
            일정이 있으면 주기 이동을 반영한 시각을 0~전체 시간으로 제한하고 재생 방향에 맞춰 진행률을 구한다. 정차 중에는 시각만 바뀐다. 일정이 없으면 반복 이월 또는 0~1 제한을 적용한 비율을 진행률로 바꾼다.
            시작 준비를 소비하고 이번 시각·최종 진행률과 revision을 확정한 뒤 촬영 카메라와 메인 카메라를 갱신한다.
            녹화 중인 상태에서 재생 끝에 멈췄으면 마지막 화면이 그려진 뒤의 녹화 종료를 예약한다.
            아직 재생 중이면 진행 표시만, 재생 끝에 멈췄으면 전체 UI를 갱신한다. 현재 방향에서 준비된 시작 마커와 통과 마커를 알린다. 콜백 예외 시 해제되지 않은 제어기는 재생·시각을 비우고 녹화를 종료한 뒤 전체 UI를 갱신한다. 예외를 다시 던지며 무효 경로의 후속 처리는 건너뛴다.
            재생하지 않거나 문서가 숨겨지면 이전 시각만 비워 일정 경과를 보존한다. 공유 기즈모·카메라 표시 배율·눈 문양 방향을 갱신한다.

    #orientTrackingMarker() -> void
        의존:
            U3dApp — 눈 문양을 향하게 할 현재 카메라; 함수: {getCamera()}
            THREE — 카메라의 월드 자세 조회; 함수: {getWorldQuaternion()}
        동작: 구체가 표시 중일 때만 카메라의 월드 quaternion을 구체 자세에 반영하여 눈 문양이 카메라 쪽을 향하게 한다. 위치·월드 반경은 바꾸지 않는다.

    #syncTrackingMarker() -> void
        동작: 구체를 먼저 숨긴다. 미리보기 중이거나 표시할 시선 지점이 없거나 월드 xyz 중 Math.fround에서 비유한수인 성분이 있으면 반환한다. 대상 좌표 참조가 바뀌었으면 기본 반경을 다시 구해 보관한다. 기본 반경에 포인트 크기의 백분율을 적용하고 월드 좌표와 색을 반영해 표시한 뒤 문양 방향을 맞춘다.

    #notify(playbackOnly: boolean = false) -> void
        의존: U3dApp — 촬영 UI 변경 후 그리기 요청; 함수: {drawWork()}
        동작:
            실제 전체 재생 시간을 조회한다. 일정이 있으면 elapsed는 일정 경과이며 미리보기의 남은 정차를 해당 시각과 재생 방향으로 구한다. 그 외에는 기존 speed·duration 기준의 위치별 경과를 쓴다.
            현재 도구·선택·미리보기·제스처에 맞춰 장면 입력과 카메라 컨트롤을 동기화한다.
            현재 도구·선택·미리보기에 맞춰 공유 기즈모를 동기화한다.
            외부 장면의 시선 구체 표시를 동기화한다.
            정렬 이벤트 복사본을 구하고 이벤트 선택과 위치 입력의 갱신 토큰을 UI에 전달한다.
            앱에 drawWork(0.2)로 다음 활성 그리기를 요청한다.

    _dispose() -> void
        의존:
            THREE — 소유 트랙 렌더 자원 제거; 함수: {removeFromParent(), dispose(), clear()}
            UInstancedMesh — 트랙 점 메시의 공유 geometry·material·인스턴스 자원 해제; 함수: {dispose()}
            Web API — 소유 입력 리스너 제거; 함수: {removeEventListener()}
            TransformControls — 기즈모 대상·장면·소유 자원 해제; 함수: {detach(), removeFromParent(), dispose()}
        동작:
            이미 해제를 시작했으면 반환한다. _disposed를 먼저 true로 만들고 진행 편집을 취소한 뒤 고정 지점·시선 키프레임과 전환 범위·지정 상태·편집 선택을 비우고 미리보기를 끝낸다.
            등록한 입력 제거 함수를 실행하고 보관했던 컨트롤 활성값을 복원한 뒤 컨트롤·중지 목록을 비운다.
            objectChange 제거를 마친 기즈모를 대상과 장면에서 분리하여 dispose하고 참조를 비운다. 대리 객체도 장면에서 제거한다.
            트랙 그룹·트랙 점 인스턴스·시선 구체를 각각 분리한다. 트랙 점의 공유 자원은 UInstancedMesh.dispose()에 위임하고 시선 구체의 geometry·material·texture는 각자 해제한다. 트랙 그룹의 선·카메라 외형 geometry와 material도 해제하고 그룹·실행 취소 기록·점 목록·구간 속도·정차·점 진행률 배열·일정·곡선 참조와 누적 거리 표본을 비운다.
            등록한 마커 Map을 비운다. 앱 이벤트 리스너의 해제는 앱의 수명 경로가 담당한다.

```

## 4. 공통 처리 기준과 제약

```spec
트랙의 표시 좌표는 첫 점에 대한 상대 좌표로 저장하여 큰 월드 XY의 Float32 정밀도 손실을 줄인다. 편집 데이터와 카메라 위치는 월드 좌표로 유지한다.
미리보기는 메인 카메라 객체를 교체하지 않고 촬영 카메라의 자세를 복사한다. 메인 객체를 외부에서 교체한 경우 이전 객체의 편집 자세를 새 카메라에 덮어쓰지 않는다.
점·기즈모 드래그·중간 삽입·시선 지점 지정·미리보기 중에는 보관한 컨트롤을 비활성화한다. 일반 점 편집·그리기·화면 이동과 모드 종료에서는 원래 활성값을 적용한다. 그리기 중 시작 위치로 돌아온 드래그와 취소된 포인터 입력은 점을 만들지 않는다.
UI의 최상위 레이어는 Popover API가 지원될 때 사용한다. 미지원 또는 표시 실패 시 z-index 최댓값과 body 추가 순서에 따른 대체 레이어를 사용한다.
이벤트 마커는 이전 진행률을 제외하고 이번 진행률을 포함하는 구간에서 알린다. 정방향은 진행률 오름차순, 역방향은 내림차순이며 같은 위치의 마커는 등록 순서로 알린다. 정방향 0 또는 역방향 1에서 새로 시작하면 최초 재생 tick에 그 위치의 마커를 한 번 알린다. 같은 방향으로 일시정지 후 재개할 때는 해당 위치의 이벤트를 중복 발행하지 않는다.
위치 슬라이더나 seek는 이벤트를 발생시키지 않는다. seek로 현재 방향의 시작 위치에 가면 시작 마커를 다시 준비한다. 다른 위치에서 재개하면 그 위치를 떠날 때는 이벤트를 발생시키지 않으며, 이동 중 다시 통과할 때 알린다.
반복 경계에서 정방향은 이전 주기의 1 다음 새 주기의 0, 역방향은 이전 주기의 0 다음 새 주기의 1 마커를 알린다. 정확한 경계 도착과 한 프레임의 여러 주기 통과에도 이 순서를 유지한다. 재생 방향이 바뀌거나 종료 위치에서 재생을 다시 시작하면 주기 인덱스는 0으로 초기화한다.
한 재생 프레임은 시작할 때 마커 목록을 복사하고 각 알림 직전에 해당 마커가 여전히 등록되어 있는지 확인한다. 콜백 중 추가한 마커는 현재 복사본에 넣지 않으며 이후의 통과부터 대상으로 한다.
콜백이 정지·seek·방향 전환·모드 종료로 재생 경로를 바꾸면 남아 있던 이전 경로의 마커 알림을 중단한다. 콜백 예외는 재생을 일시정지하고 호출자에게 다시 전달한다. 같은 마커에 연결된 앱 리스너의 호출 순서·once·off·unkey 동작은 기존 이벤트 디스패처 계약을 유지한다.
점 편집과 재생 정지는 이벤트 마커를 유지한다. 트랙 비우기와 카메라 트랙 모드 종료는 마커를 제거하지만 앱 camera-track-event 구독은 명시적 해제 또는 앱 해제까지 유지한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
