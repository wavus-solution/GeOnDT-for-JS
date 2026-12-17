---
title: 도로 연결과 교차로
theme: pastel-glass-map
output: roadExtension.html
editor: true
category: analysis
summary: 도로를 클릭해 연결 정보를 확인하고 선택한 도로의 차로 수, 폭, 차선 두께와 노면 색상을 바꾸거나 삭제합니다. 편집한 도로망은 JSON으로 저장하고 불러옵니다.
tags: [도로, 차로, 차선, 교차로, 도로 연결, 정지선, 여의도역, 비신호 교차로, 주도로 우선, 도로 정보, 도로 편집, 도로 삭제, JSON]
apis: [UAnalyRoad, UAnalyRoad.setRoad, UAnalyRoad.getAbsorption, UAnalyRoad.addRoad, UAnalyRoad.isDrawRoad, UAnalyRoad.removeEventListener, UAnalyRoad.getRoad, UAnalyRoad.getRoads, UAnalyRoad.removeRoad, UAnalyRoad.clearRoad, U3dRoadExtension.setWidth, U3dRoadExtension.setLanes, U3dRoadExtension.setColor, U3dRoadExtension.setLineWidthScale, U3dRoadExtension.setIntersectionMode, U3dRoadExtension.getIntersectionMode, UAnalyRoad.setLineWidthScale, UAnalyRoad.getLineWidthScale, UAnalyRoad.setIntersectionMode, UAnalyRoad.getIntersectionMode, UAnalyRoad.setSelect, UAnalyRoad.getSelected, UAnalyRoad.clearSelect, UAnalyRoad.getRoadInfo, UAnalyRoad.save, UAnalyRoad.load]
runtime:
  home: {longitude: 126.924, latitude: 37.5219, height: 450, duration: 0, pitch: 0}
  baseLayers: [base]
  terrain: {enabled: false}
  commonUi: {terrainLayerPanel: false}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
verification:
  scenarios:
    - id: initial-yeouido
      states:
        panel: {type: element, selector: '#roadExtension-panel', properties: [visible]}
        selected: {type: element, selector: '[data-road-scene="cross"][aria-pressed="true"]', properties: [visible]}
        width: {type: element, selector: '#roadExtension-width', properties: [value]}
        wide: {type: element, selector: '[data-road-dimensions] div:last-child dd', properties: [text]}
      expect:
        panel: {visible: true}
        selected: {visible: true}
        width: {value: '3.5'}
        wide: {text: '35.0 m'}
    - id: switch-to-connection
      actions:
        - {type: click, selector: '[data-road-scene="join"]'}
      states:
        selected: {type: element, selector: '[data-road-scene="join"][aria-pressed="true"]', properties: [visible]}
        status: {type: element, selector: '[data-road-status]', properties: [text]}
      expect:
        selected: {visible: true}
        status: {text: '왼쪽은 편도 1차로, 오른쪽은 편도 2차로입니다. 점선이 시작되는 위치를 확인하세요.'}
sources:
  - {id: main, path: ./roadExtension.main.js, language: javascript, editable: true}
  - {id: ui, path: ./roadExtension.ui.js, language: javascript, editable: true}
  - {id: api, path: ./roadExtension.api.js, language: javascript, editable: false}
  - {id: html, path: ./roadExtension.html, language: html, editable: true}
  - {id: css, path: ./roadExtension.css, language: css, editable: true}
---

# 도로 연결과 교차로

첫 화면에서 **여의도역 사거리**를 중심으로 주변 도로망을 살펴봅니다. 교차로 방식을 바꿔 정지선과 차선이 이어지는 구간을 비교하거나, 1 → 2차로 연결과 T자 교차로를 선택해 구조를 자세히 확인해 보세요. 지도에 직접 그린 도로는 예시를 바꿔도 유지됩니다.

## 다루는 기능

- `UAnalyRoad.setRoad()`로 위경도 좌표와 편도 차로 수가 정해진 도로를 생성합니다.
- `UAnalyRoad.getAbsorption()`으로 두 도로에서 연결할 끝을 선택합니다.
- `UAnalyRoad.setIntersectionMode()`로 기본 방식을 정하고 `U3dRoadExtension.setIntersectionMode()`로 도로별 방식을 지정합니다.
- `UAnalyRoad.addRoad()`로 여러 도로를 그리면 가깝게 마주 보는 끝이 자동으로 연결됩니다. `U3dRoadExtension.setWidth()`로 마지막으로 그린 도로의 폭을 조절합니다.
- `UAnalyRoad.setLineWidthScale()`로 공통 차선 두께를 설정합니다. 선택한 도로의 차로 수와 폭, 노면 색상, 별도 차선 두께는 `U3dRoadExtension`의 `setLanes()`, `setColor()`, `setLineWidthScale()`로 조절합니다.
- `UAnalyRoad.setSelect(true)`로 지도 클릭을 활성화하고 `getRoadInfo()`로 선택한 도로의 차로·연결·교차 정보를 읽습니다.
- `UAnalyRoad.save()`와 `load()`로 도로와 연결부를 함께 저장하고 복원합니다.

## 사전 조건

GeOnDT 라이선스와 WebGL을 지원하는 브라우저가 필요합니다. 공통 런타임이 기본 배경지도를 불러오므로 배경지도 서버에 연결할 수 있어야 합니다. 이 예제는 지형 고도 레이어를 끈 상태에서 시작합니다. 도로가 화면 밖으로 벗어나면 선택한 예시 버튼을 다시 누르세요.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 예제를 엽니다. | 첫 번째 버튼인 여의도역 사거리가 선택되고 도로 29개와 자동 연결부 3개가 표시됩니다. |
| 1 → 2차로 연결을 선택합니다. | 왼쪽의 좁은 도로에서 오른쪽의 넓은 도로로 이어지며 점선이 추가됩니다. |
| 지도 왼쪽에서 선택 모드를 켜고 오른쪽 도로와 가운데 연결부를 차례로 클릭합니다. | 클릭한 구간만 강조됩니다. 왼쪽 도로 정보 창에 도로의 차로 수와 폭, 연결부 양쪽의 도로 이름과 끝점이 표시됩니다. |
| 왼쪽 도로를 다시 클릭하고 편집 탭에서 편도 3차로, 차로 폭 4 m, 차선 두께 1.5배와 노면 색상을 선택한 뒤 변경 적용을 누릅니다. | 선택한 도로의 왕복 폭이 24 m가 되고 연결부가 양쪽 차로 수에 맞춰 바뀝니다. 오른쪽 도로의 설정은 유지됩니다. |
| 편집 탭에서 선택 도로 삭제를 누른 뒤 취소합니다. | 선택한 도로와 연결부가 남습니다. |
| 다시 선택 도로 삭제를 누르고 삭제 확인을 누릅니다. | 왼쪽 도로와 연결부가 사라집니다. 남은 오른쪽 도로를 선택할 수 있습니다. |
| 빈 지도를 클릭하거나 도로 정보 창을 닫습니다. | 강조와 정보 창이 사라지고 선택 모드는 유지됩니다. |
| 여의도역 사거리에서 신호 교차로를 선택합니다. | 의사당대로와 여의나루로가 만나는 네 방향에 정지선이 생깁니다. 교차로 안에서는 중앙선과 차로 구분 점선이 끊깁니다. |
| 신호등 확대를 누르고 자동 모드에서 지켜봅니다. | 선택한 진입 방향의 현재 신호와 해당 신호가 바뀔 때까지 남은 시간이 표시됩니다. |
| 수동으로 바꿔 황색을 누른 뒤 다른 교차로를 선택합니다. | 해당 방향은 황색을 유지하고 다른 자동 교차로는 계속 순환합니다. |
| 예시 전체의 차로 폭을 4 m로 변경합니다. | 편도 2차로 구간의 왕복 폭은 16 m, 3차로 구간은 24 m, 5차로 구간은 40 m가 됩니다. |
| 비신호 교차로(주도로 우선)를 선택합니다. | 여의도역 사거리에서는 의사당대로가 주도로가 되어 여의나루로 양쪽 진입부에만 정지선이 남습니다. |
| 의사당대로를 선택하고 편집 탭에서 교차로 방식을 신호로 바꾼 뒤 변경 적용을 누릅니다. | 여의도역 사거리의 네 방향에 정지선이 생깁니다. 의사당대로와 교차하지 않는 도로끼리는 기존 비신호 설정을 따릅니다. |
| 여의나루로에 비신호를 지정하고 정보 탭을 엽니다. | 의사당대로와 만나는 곳에는 신호가 우선 적용됩니다. 국제금융로와 만나는 곳은 비신호 교차로에 표시됩니다. |
| T자 교차로를 선택합니다. | 두 도로 모두 편도 2차로입니다. 가로로 관통하는 도로가 주도로이고 아래쪽 진입부에만 정지선이 생깁니다. |
| 다시 신호 교차로를 선택합니다. | 같은 T자 교차로의 세 진입 방향에 정지선이 생깁니다. |
| 차선 두께를 1.5배로 변경합니다. | 왕복 폭은 그대로이고 중앙선, 점선, 가장자리선, 정지선이 기본 두께보다 50% 굵어집니다. |
| 편도 1~6차로 중 하나를 선택하고 그리기 시작을 누릅니다. | 현재 예시와 기존 도로를 유지하고 새 도로의 시작점을 기다립니다. |
| 첫 도로에 20 m 이상 간격으로 두 점 이상 찍고 마지막 점을 더블클릭합니다. | 첫 도로가 완성되고 다음 도로의 시작점을 받을 수 있습니다. |
| 차로 수와 폭을 바꾼 뒤 첫 도로 끝 가까이에 새 시작점을 찍습니다. 같은 방향으로 20 m 이상 더 나아가 더블클릭합니다. | 가깝게 마주 보는 두 끝이 자동으로 연결됩니다. 도로 수는 2개로 표시됩니다. |
| 다음 도로를 그리기 전에 다른 예시를 누릅니다. | 이전 예시만 교체됩니다. 직접 그린 두 도로와 그 사이의 연결부는 남고 계속 그릴 수 있습니다. |
| 그리기 종료를 누르고 폭을 바꿉니다. | 도로가 그대로 남고 두 번째로 그린 도로의 차로 폭이 바뀝니다. |
| JSON 저장을 누릅니다. | 예시와 직접 그린 도로, 연결부가 함께 `roads.json` 파일에 저장됩니다. |
| 다른 예시로 바꾼 뒤 JSON 불러오기에서 저장한 파일을 선택합니다. | 기존 장면이 파일의 도로와 연결부로 교체됩니다. 차선 두께와 교차로 방식도 복원됩니다. |
| 도로 추가를 누릅니다. | 직접 그리거나 불러온 도로를 유지한 채 입력을 재개합니다. |
| 전체 초기화를 누릅니다. | 모든 도로가 사라지고 예시 선택이 해제됩니다. 편도 2차로, 차로 폭 3.5 m, 차선 두께 1배, 신호 교차로로 설정됩니다. |
| 초기화 후 직접 도로를 그린 다음 여의도역 사거리를 누릅니다. | 빈 지도에서 그리기를 시작합니다. 여의도역 사거리를 누르면 직접 그린 도로를 유지한 채 해당 예시가 추가됩니다. |

## 관련 API

### 차로 수가 다른 도로 연결

`line`은 편도 차로 수이고 `width`는 차로 한 개의 폭입니다. `getRoads().slice(-2)`로 방금 추가한 예시 도로 두 개를 가져와 넓은 도로의 시작점과 좁은 도로의 끝점을 순서대로 지정합니다.

{{example-code:main:road.join}}

### 교차로 생성

**여의도역 사거리**가 기본 예시입니다. 예제에 포함된 `assets/yeouido.json`에서 편도 1~5차로 도로 29개와 자동 연결부 3개를 읽습니다. `load()`로 저장된 중심선과 접합 위치를 복원하고 교차 영역을 다시 계산합니다.

직접 그린 도로가 있으면 기존 도로망에 예시 데이터를 합쳐 불러옵니다. 도로 이름이 겹치면 예시의 이름과 연결·교차 참조를 함께 바꿉니다. 예시를 교체할 때는 파일에 포함된 도로 전체를 한 묶음으로 처리합니다. **전체 초기화**를 누르면 예시를 다시 선택할 때까지 지도에 도로가 표시되지 않습니다.

{{example-code:main:road.cross}}

T자 교차로를 만들 때는 아래에서 올라오는 세로 도로를 가로 도로의 중심에서 끝냅니다.

{{example-code:main:road.tee}}

### 교차로별 4구 신호등

예제의 공통 프록시를 통해 NAS의 `https://3d-dev.geon.kr/data/component/signal-kr-4/signal-kr-4.glb`를 불러옵니다. 여의도역 일대와 T자 예시, 직접 그린 도로와 불러온 도로망의 신호 교차로에 배치합니다. 실제 진입 방향만 표시하며 비신호 교차로와 차로 연결부는 제외합니다. 교차로와 진입 방향을 선택하면 해당 신호등을 정면에서 봅니다. 같은 예시 버튼을 다시 누르면 전경으로 돌아옵니다.

각 교차로는 **자동**으로 시작하며 여러 교차로를 불러오면 시작 시점이 분산됩니다. 사거리에서는 두 도로의 양방향 직진을 차례로 켠 뒤 같은 순서로 보호 좌회전을 켭니다. T자에서는 실제 출구가 있는 방향만 허용합니다. 교차로에서 도로를 끊어 그렸을 때는 서로 마주 보는 방향에서 15도 이내인 진입로도 직진으로 연결합니다.

직진은 10초, 좌회전은 4초이며 각 단계 뒤에 황색 2초와 전 방향 정지 1초가 이어집니다. 일반 사거리의 한 주기는 40초입니다. 코드 편집기에서 `main.js` 맨 위의 `SECONDS`를 바꾸면 예시 시간을 조절할 수 있습니다.

{{example-code:main:road.cycle}}

**수동**을 선택하면 그 교차로의 현재 신호를 유지합니다. 원하는 진입 방향을 고르고 `setSignal('left')`처럼 문자열 하나로 상태를 바꿉니다. `red`는 정지, `yellow`는 황색, `left`는 적색과 좌회전, `green`은 직진, `both`는 좌회전과 직진, `off`는 소등입니다. 다시 자동으로 전환하면 전 방향 정지부터 시작합니다. 수동 신호와 주기 진행 상태는 화면에서만 유지되며 도로 JSON에는 저장하지 않습니다.

신호 주기와 배치, 모델 제어 코드는 모두 `main.js`에 있습니다. 모델을 교체하려면 GLB 경로와 `createSignalModel`의 모프 타깃 이름을 맞춥니다. 지주 바닥을 원점으로 두고 가로대(`Boom`)와 등기구(`SignalHead`)를 분리해 차로 폭에 맞게 가로대만 늘립니다.

{{example-code:main:road.signal}}

### 교차로 방식 선택

신호 교차로(`'signal'`, 기본값)에서는 모든 진입 방향에 정지선을 표시합니다. 비신호 교차로에서 주도로를 우선하는 설정(`'priority'`)을 적용하면 부도로 진입부에만 정지선을 표시합니다. 이때 주도로의 흰 점선은 교차로 안에서도 이어지고 노란 중앙선은 회전할 수 있도록 두 도로가 겹치는 구간에서만 끊깁니다.

T자에서는 교차로를 지나 계속 이어지는 도로가 주도로입니다. 십자에서는 차로 수와 차로 하나의 폭을 곱한 값이 더 큰 쪽을 우선합니다. 폭까지 같으면 먼저 그린 도로가 주도로입니다. 생성 옵션에서 `drawStopLine`을 `false`로 지정하면 두 방식 모두 정지선을 생략합니다.

{{example-code:main:road.intersectionMode}}

오른쪽 **교차로 기본 방식**은 `analysis.getIntersectionMode()`로 읽습니다. 그리기 중에도 변경할 수 있으며 예시를 바꾸어도 유지됩니다.

도로를 선택하고 왼쪽 **편집 → 교차로 방식**에서 **전체 설정 사용**, **신호**, **비신호** 중 하나를 고른 뒤 **변경 적용**을 누르세요. 선택한 도로가 지나는 교차로마다 상대 도로의 설정도 함께 확인합니다.

| 두 도로의 개별 설정 | 실제 교차로 방식 |
| --- | --- |
| 둘 다 전체 설정 사용 | 오른쪽 패널의 기본 방식 |
| 한쪽만 지정 | 그 도로가 지정한 방식 |
| 양쪽 모두 같은 방식 지정 | 양쪽이 지정한 방식 |
| 한쪽은 신호, 다른 쪽은 비신호 | 신호 |

`road.setIntersectionMode('priority')`는 비신호를, `road.setIntersectionMode('signal')`은 신호를 지정합니다. `road.setIntersectionMode(null)`로 지정을 해제합니다. `road.getIntersectionMode(other)`는 두 도로가 만나는 곳의 실제 방식을 반환합니다. **정보** 탭에서 이 값에 따라 분류된 상대 도로 목록을 확인할 수 있습니다.

### 직접 그리기와 자동 연결

그리기 시작을 누르면 예시가 표시된 상태에서 `addRoad()`로 지도 입력을 시작합니다. 마지막 점을 더블클릭하면 예시를 바꿔도 직접 그린 도로가 남습니다. 예시와 맞닿아 자동으로 연결된 도로는 예시를 교체하면 원래 끝점까지 다시 표시됩니다.

한 도로에서 연속으로 찍는 점은 20 m 이상 띄워야 합니다. 다음 도로의 시작점은 앞 도로의 끝점에 더 가깝게 찍어도 됩니다.

두 도로가 떨어져 있으면 끝점 사이가 8 m 이내일 때 자동 연결을 시도합니다. 같은 방향으로 그리다가 두 도로의 끝부분이 겹치면 끝점 사이가 최대 16 m여도 연결할 수 있습니다. 예를 들어 앞 도로의 끝에서 10 m 정도 뒤로 돌아가 다음 도로를 시작한 뒤, 앞 도로와 같은 방향으로 길게 그려 보세요.

두 경우 모두 진행 방향 차이가 30도 이내이고 높이가 맞아야 합니다. 옆으로 크게 어긋나거나 굽은 구간이나 기존 교차로 때문에 폭을 바꿀 공간이 부족하면 자동으로 연결하지 않습니다. 연결된 구간에는 정지선을 그리지 않습니다.

이미 연결된 끝은 제외합니다. 직각으로 교차하거나 한 도로의 옆면에 다른 도로가 진입하는 T자는 교차로로 처리합니다. `setRoad()`로 만든 예시에서는 연결할 두 끝을 `getAbsorption()`으로 직접 지정합니다.

`getRoads()`에는 예시와 자동·수동 연결부도 포함됩니다. 직접 그린 도로의 수와 마지막 도로의 폭을 구할 때는 예시 목록인 `sceneRoads`와 원본 입력점이 없는 연결부를 제외합니다.

{{example-code:main:road.drawnRoads}}

더블클릭하면 도로가 확정되고 `dblclick` 콜백이 끝난 뒤 자동 연결이 진행됩니다. 다음 도로를 계속 그릴 수 있으며, 그리기 종료를 누르면 `removeEventListener()`로 입력을 해제합니다.

{{example-code:main:road.draw}}

### 차로 폭 변경

왕복 전체 폭은 차로 하나의 폭에 편도 차로 수와 2를 곱한 값입니다. 그리기 대기 중에는 다음 도로의 폭을 정합니다. 그리기를 종료하면 `setWidth()`로 마지막에 직접 그린 도로의 폭을 바꿉니다. 예시만 있으면 예시의 모든 도로 폭을 함께 바꿉니다. 이때 왼쪽 편집 탭에서 따로 바꿨던 차로 폭도 같은 값으로 바뀝니다.

{{example-code:main:road.width}}

### 차선 두께 변경

`scale`은 기본 두께에 대한 배율입니다. 예제 슬라이더에서 0.5배부터 2배까지 0.1배씩 조절할 수 있습니다. 직접 그리는 중에도 변경할 수 있고, 예시를 전환하거나 새 도로를 그릴 때도 배율이 유지됩니다. 현재 배율은 `analysis.getLineWidthScale()`로 읽습니다. 개별 배율을 지정한 도로에는 해당 도로의 설정이 우선합니다.

{{example-code:main:road.lineWidth}}

### 도로 정보 조회

지도 왼쪽에서 **선택 모드**를 켜고 도로나 연결부를 클릭하세요. 클릭한 구간이 강조되고 도구 아래에 **도로 정보** 창이 열립니다.

`setSelect(true)`를 호출한 뒤 `select` 이벤트를 등록합니다. 선택한 도로를 `getRoadInfo()`에 전달하면 `line`은 편도 차로 수를, `width`는 차로 하나의 폭을 나타냅니다. 차로 수가 바뀌는 연결부에서는 `connections`의 양쪽 도로 값을 확인하세요.

{{example-code:main:road.info}}

도로 이름을 알고 있다면 `analysis.getRoad(name)`으로 도로 원본을 조회할 수 있습니다. 일치하는 도로가 없으면 `undefined`를 반환합니다. 조회한 도로를 `analysis.getRoadInfo(road)`에 전달하면 차로와 연결 정보를 복사한 객체를 받습니다.

`connections`의 `end`와 `otherEnd`는 각각 선택한 도로와 상대 도로가 만나는 쪽을 나타냅니다. 시작점은 `start`, 끝점은 `end`입니다. `automatic`은 직접 그린 두 도로가 자동으로 연결됐는지 알려 줍니다. 교차로에서 만나는 도로 이름은 `intersections`에 따로 담깁니다.

정보 창을 닫으면 `clearSelect()`로 도로의 강조를 해제합니다. 빈 지도를 클릭해도 창이 닫히고 다른 도로를 바로 선택할 수 있습니다. **선택 모드**를 다시 누르면 `setSelect(false)`로 조회를 종료합니다.

### 선택한 도로 편집과 삭제

일반 도로를 클릭하고 왼쪽 **도로 정보 → 편집**에서 값을 조절합니다. **변경 적용**을 누르면 선택한 도로만 바뀌고, 해당 도로와 만나는 연결부와 교차로는 새 형상에 맞춰 다시 계산합니다. 연결부를 클릭했다면 지도에서 연결부 양쪽의 일반 도로 중 하나를 선택하세요.

- **차로 수와 폭**은 편도 1~6차로, 차로당 3~5 m 범위에서 정할 수 있습니다. 적용 전 왕복 도로 폭을 확인하세요.
- **차선 두께**는 0.5~2배 중 하나로 지정할 수 있습니다. **전체 설정 사용**을 선택하면 오른쪽 슬라이더의 현재 배율을 따릅니다.
- **노면 색상**은 윗면에 적용됩니다. 도로의 측면과 차선 색은 유지됩니다. 선택을 해제하면 강조 효과 없이 색상을 확인할 수 있습니다.
- **교차로 방식**은 선택한 도로가 지나는 교차로에 적용됩니다. 상대 도로에 지정한 값은 그대로 유지됩니다.

{{example-code:main:road.edit}}

**선택 도로 삭제 → 삭제 확인**을 누르면 선택한 도로와 이 도로에 붙은 연결부가 함께 사라집니다. 자동으로 연결했던 상대 도로의 끝을 복원하고 교차하던 도로의 차선을 다시 그립니다. **취소**를 누르면 도로망을 그대로 유지합니다.

{{example-code:main:road.remove}}

### 도로를 JSON으로 저장하고 불러오기

지도 왼쪽의 **JSON 저장**과 **JSON 불러오기**는 도로 설정 패널을 닫아도 사용할 수 있습니다. 도로를 그리는 중이라면 마지막 점을 더블클릭해 확정하세요. **JSON 저장**을 누르면 현재 장면의 모든 도로와 연결부가 `roads.json`에 담깁니다.

| 버전 1 파일의 항목 | 저장하는 값 |
| --- | --- |
| `roads` | 그린 순서대로 담은 도로와 연결부입니다. `name`은 각 구간을 구분하는 고유 이름입니다. |
| `line`, `width`, `height` | 편도 차로 수, 차로 하나의 폭, 중심선 표본 간격입니다. |
| 각 도로의 `color`, `lineWidthScale` | 선택 강조를 제외한 노면 색상과 개별 차선 두께 배율입니다. 이전 파일에 이 두 값이 없으면 기본 회색과 공통 배율을 사용합니다. |
| 각 도로의 `intersectionMode` | `signal`은 신호, `priority`는 비신호(주도로 우선)입니다. `null`이거나 필드가 없으면 해당 도로에 개별 지정이 없습니다. |
| `positions`, `center` | 처음 찍은 점과 곡선·접합 위치를 반영한 중심선입니다. 각 점의 `x`, `y`, `z`는 경도, 위도, 높이(m)입니다. |
| `connections` | 양쪽 도로의 이름과 연결 위치, 차로 정보, 자동·수동 구분입니다. 자동 연결부의 `original`에는 연결 해제 시 복원할 끝 구간이 들어갑니다. |
| `intersections` | 저장 시 교차한 도로 이름입니다. 불러오면 현재 지형과 복원한 도로 형상으로 교차 영역을 다시 계산합니다. |
| `lineWidthScale`, `intersectionMode`, `drawStopLine` | 공통 차선 두께 배율, 교차로 기본 방식, 정지선 사용 여부입니다. |
| `roadExample` | 예제가 추가하는 선택 항목입니다. 예시 종류와 해당 도로·연결부의 이름을 저장해 불러온 뒤에도 예시만 교체할 수 있습니다. 삭제한 구간의 자리는 `null`로 남겨 나머지 도로의 순서와 표시 이름을 유지합니다. |

연결부는 양쪽 도로의 단면에서 다시 생성하므로 `positions`와 `center`가 비어 있습니다. 선택 강조와 사용자 지정 텍스처·라벨은 저장 대상에서 제외됩니다.

{{example-code:main:road.export}}

**JSON 불러오기**에서 이 예제로 저장한 버전 1 파일을 선택하세요. 불러올 때 한 도로의 편도 차로 수와 예상 단면 수의 곱이 100,000을 넘으면 과도한 메모리 사용을 막기 위해 중단합니다.

`load()`로 도로망을 복원하면 예제가 이전 도로의 기하와 재질을 정리합니다. `roadExample`이 없는 파일은 모든 도로를 직접 그린 도로처럼 보존합니다. 파일을 읽거나 복원하지 못하면 패널에 오류를 표시하고 기존 도로를 유지합니다.

{{example-code:main:road.import}}

### 도로 정리

다른 예시를 선택하면 이전 예시의 도로와 연결부를 분리합니다. 여의도역 도로망만 있는 경우에는 `clearRoad()`로 한 번에 비우고, 직접 그린 도로가 있으면 `removeRoad()`로 예시 도로만 제거합니다. **전체 초기화**를 누르거나 예제를 종료하면 모든 도로를 분리합니다. 지도에서 분리된 도로의 기하와 재질만 해제합니다.

{{example-code:main:road.reset}}

{{example-code:main:road.release}}
