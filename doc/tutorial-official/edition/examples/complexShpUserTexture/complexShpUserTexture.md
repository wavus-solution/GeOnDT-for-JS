---
title: "SHP 사용자 텍스처 모델 레이어"
theme: pastel-glass-map
output: complexShpUserTexture.html
editor: true
category: model
summary: "SHP 변환 데이터로 사용자 텍스처 건물을 표시하고, 선택·편집·내보내기와 건물 면의 일조량 분석을 수행합니다."
tags: [SHP, 사용자 텍스처, 건물 편집, 일조량]
apis:
  - "addLayer"
  - "addSelect"
  - "createloadingBar"
  - "createPromise"
  - "endAnalySunAmount"
  - "endloadingBar"
  - "fitLayerExtent"
  - "getAnalysis"
  - "getCameraState"
  - "getDomElement"
  - "getGoogleRectangleDefine"
  - "getLayerByName"
  - "getScene"
  - "getTimeSun"
  - "getTimeSunrise"
  - "getTimeSunset"
  - "intersectAtPixel"
  - "loadingBar"
  - "off"
  - "on"
  - "removeLayer"
  - "removeSelect"
  - "setFlyMode"
  - "setGeoCenterToOverviewMap"
  - "setHomePosition"
  - "setIntensityLight"
  - "setNameBaseLayer"
  - "setPanMode"
  - "setRotationOverviewMap"
  - "setSunShineMode"
  - "setTimeSun"
  - "showLayer"
  - "U3dAPP"
  - "U3dModelShapeLayer"
  - "U3dSelect"
  - "UMeshWriter"
  - "UOBJWriter"
  - "updateHomePosition"
  - "vector3ToGeoGraphic"
runtime:
  home: {longitude: 126.9395, latitude: 37.52, height: 450, duration: 2, pitch: 60}
  baseLayers: []
  terrain: {enabled: false}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
sources:
  - {id: main, path: ./complexShpUserTexture.main.js, language: javascript, editable: true}
  - {id: ui, path: ./complexShpUserTexture.ui.js, language: javascript, editable: true}
  - {id: html, path: ./complexShpUserTexture.html, language: html, editable: true}
  - {id: css, path: ./complexShpUserTexture.css, language: css, editable: true}
imports: []
verification:
  scenarios:
    - id: initial-building-panel
      states:
        panel: {type: element, selector: "#analy-popup", properties: [visible]}
        debug: {type: element, selector: "#sun-amount-timing", properties: [visible]}
        notice: {type: element, selector: "#sun-amount-notice", properties: [visible]}
      expect:
        panel: {visible: true}
        debug: {visible: false}
        notice: {visible: false}
    - id: empty-analysis-feedback
      actions:
        - {type: click, selector: "#sunAmount"}
      states:
        title: {type: element, selector: "#sun-amount-notice-title", properties: [text]}
        notice: {type: element, selector: "#sun-amount-notice", properties: [visible]}
        run: {type: element, selector: "#sunAmount", properties: [disabled]}
      expect:
        title: {text: "분석할 지점을 선택하세요"}
        notice: {visible: true}
        run: {disabled: false}
    - id: close-building-panel
      actions:
        - {type: click, selector: ".popup-exit"}
      states:
        panel: {type: element, selector: "#analy-popup", properties: [visible]}
      expect:
        panel: {visible: false}
    - id: switch-floor-to-area
      actions:
        - {type: click, selector: ".btn-select"}
        - {type: click, selector: ".btn-select-floor"}
        - {type: select, selector: "select[name='mode']", value: area}
      states:
        mode: {type: element, selector: "select[name='mode']", properties: [value]}
        buildingSelection: {type: element, selector: ".btn-select.active", properties: [count]}
        floorSelection: {type: element, selector: ".btn-select-floor.active", properties: [count]}
      expect:
        mode: {value: area}
        buildingSelection: {count: 1}
        floorSelection: {count: 0}
featured: false
migrationSource: complexShpUserTexture.html
migrationFingerprint: ff5b39d0390d1e0b880448dcb2235692163314159582117207d3cd5eea1db000
dependencies: []
---

# SHP 사용자 텍스처 모델 레이어

SHP에서 변환한 건물 데이터를 불러와 면마다 다른 텍스처를 적용합니다. 하나의 세로 패널에서 건물 목록, 일조량 분석, 선택·편집 및 내보내기를 조작합니다.

## 다루는 기능

- `U3dModelShapeLayer`의 `styleFunction`과 `multiSideFunction`으로 지붕·벽·창문·로고의 텍스처를 지정합니다.
- `U3dSelect`로 건물을 클릭하거나 영역으로 선택하고, 선택한 건물의 색상·불투명도·라벨과 위치·회전·크기를 편집합니다.
- `getAnalysis('SunAmount')`로 얻은 분석 객체의 `analySunAmount()`에 건물 면의 분석점을 전달하고 진행률을 표시합니다.
- `UOBJWriter`와 `UMeshWriter`로 선택한 건물을 내보냅니다.

## 사전 조건

- 엔진과 예제에서 사용하는 건물 데이터·텍스처 서버에 접근할 수 있어야 합니다. 데이터를 불러오지 못하면 건물 목록이 비어 있습니다.
- 예제는 설정된 SHP 변환 데이터를 준비합니다. **샘플 모델 보기**를 눌러 지도에 건물을 추가합니다. 로컬 SHP 파일을 직접 업로드하는 화면은 제공하지 않습니다.
- 건물을 먼저 선택해야 편집·라벨 적용·내보내기를 사용할 수 있습니다. 일조량 분석 전에는 건물이나 층을 선택해 분석 지점을 준비합니다.
- 텍스처 배열과 면별 선택 기준은 `main.js`의 `textureList`, `styleFunction`, `multiSideFunction`에서 설정합니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 설계 건물 도구 열기 | 오른쪽 패널에 건물 목록, 선택, 일조량 분석, 내보내기 도구가 표시됩니다. |
| 샘플 모델 보기 클릭 | 준비한 데이터의 건물이 지도와 설계 건물 목록에 표시됩니다. |
| 건물 이름 클릭 또는 건물 선택 후 지도 클릭 | 선택한 건물 정보가 **건물 선택** 카드 바로 아래에 표시됩니다. Shift + 클릭으로 여러 건물을 선택할 수 있습니다. |
| 선택 방식을 영역으로 변경 | 건물 선택 모드를 바로 활성화합니다. 층 선택 중이었다면 층 선택을 해제하고, 지도에 그린 영역으로 건물을 선택합니다. 선택을 껐다 켜도 현재 선택 방식이 유지됩니다. |
| 건물 선택 후 위치·회전·크기 조절 | 왼쪽 편집 창에서 선택한 건물을 변형합니다. 선택을 해제하면 편집 창이 닫힙니다. |
| 색상·불투명도 입력 후 적용 | 선택한 건물 또는 선택 건물이 속한 레이어에 스타일을 적용합니다. 불투명도는 0이 완전 투명, 1이 완전 불투명입니다. |
| 왼쪽 편집 창에서 건물 라벨 입력 후 적용 | 선택한 건물에 라벨이 표시됩니다. 라벨이 이미 있으면 입력한 문구로 바뀝니다. |
| 건물이나 층 선택 후 일조량 분석 실행 | 화면 중앙 상단에 진행률과 완료 지점 수가 표시됩니다. 분석 중에는 실행 버튼이 비활성화되고, 완료 알림은 4초 뒤 사라집니다. |
| 분석 지점 없이 실행 또는 분석 오류 | 상단 알림에 지점 선택 안내나 오류가 표시됩니다. 건물이나 층을 다시 선택해 실행합니다. 안내·오류 알림은 6초 뒤 사라집니다. |
| 선택 건물 내보내기 펼치기 | OBJ 또는 UMesh로 내보냅니다. UMesh 텍스처 상하 반전 여부를 조절할 수 있습니다. |
| 목록의 개별 삭제 또는 전체 지우기 | 해당 건물 레이어 또는 전체 설계 건물 레이어를 제거합니다. |

## 관련 API

| API | 이 예제에서의 역할 |
| --- | --- |
| `U3dModelShapeLayer` | SHP 변환 데이터로 건물 레이어를 생성하고 스타일·텍스처를 지정합니다. |
| `U3dSelect` | 클릭·영역 선택과 선택 결과 조회를 담당합니다. |
| `getAnalysis('GizmoModel')` | 선택한 건물의 위치·회전·크기 편집 도구를 제공합니다. |
| `getAnalysis('SunAmount')`, `analySunAmount()` | 선택한 건물 면을 분석합니다. 이 예제는 초기화 시점 날짜의 일출부터 일몰까지를 사용합니다. |
| `vector3ToGeoGraphic()` | 현재 건물 변환을 반영한 분석 좌표를 분석 API의 입력 좌표로 변환합니다. |
| `UOBJWriter`, `UMeshWriter` | 선택 건물의 파일 내보내기를 담당합니다. |

## 디버그 시간 표시

`main.js` 맨 위의 `DEBUG_SUN_AMOUNT_TIMING` 기본값은 `false`입니다. `true`로 바꾸면 일조량 분석 카드에 완료 지점의 평균·최근 처리 시간이 표시됩니다. 사용자 진행률 알림은 이 설정과 관계없이 표시됩니다.

진행률은 완료한 지점 수를 기준으로 합니다. 지점마다 처리 비용이 다르므로 남은 시간을 의미하지 않습니다. 예제 재실행이나 종료 시 진행률 알림 타이머와 예약한 분석 작업을 정리합니다.
