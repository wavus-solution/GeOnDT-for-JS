---
title: "객체 알람 설정"
theme: pastel-glass-map
output: analysisAlarm.html
editor: true
category: analysis
summary: "마우스 클릭을 통해 특정 객체에 대한 알람을 설정하는 예제입니다. 단일 및 다중 객체를 선택하거나 클릭 지점에 POI를 생성하여 알람 기능을 줄 수 있습니다. 추가적으로 알람 횟수, 속도, 유형을 편집할 수 있는 기능을 제공합니다."
tags: []
apis:
  - "addLayer"
  - "clearAllAnalysis"
  - "create3DFModelLayer"
  - "createloadingBar"
  - "createGroupLayer"
  - "endloadingBar"
  - "getAnalysis"
  - "getCameraState"
  - "getGoogleRectangleDefine"
  - "off"
  - "on"
  - "setGeoCenterToOverviewMap"
  - "setHomePosition"
  - "setNameBaseLayer"
  - "setRotationOverviewMap"
  - "showLayer"
  - "U3dAPP"
  - "U3dHeightXYZLayer"
  - "U3dImageXYZLayer"
  - "updateHomePosition"
runtime:
  home: {longitude: 126.9395, latitude: 37.52, height: 450, duration: 2, pitch: 60}
  baseLayers: [satellite]
  terrain: {enabled: true, preset: korea}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
verification:
  scenarios:
    - id: initial-map
      states:
        canvas: {type: element, selector: "#map canvas", properties: [exists, visible]}
        rail: {type: element, selector: "[data-legacy-toggle-state]", properties: [exists, visible]}
        panel: {type: element, selector: "#analy-popup", properties: [exists, visible]}
      expect:
        canvas: {exists: true, visible: true}
        rail: {exists: true, visible: true}
        panel: {exists: true, visible: true}
sources:
  - {id: main, path: ./analysisAlarm.main.js, language: javascript, editable: true}
  - {id: ui, path: ./analysisAlarm.ui.js, language: javascript, editable: true}
  - {id: html, path: ./analysisAlarm.html, language: html, editable: true}
  - {id: css, path: ./analysisAlarm.css, language: css, editable: true}
imports: []
migrationSource: analysisAlarm.html
dependencies: []
---

# 객체 알람 설정

마우스 클릭을 통해 특정 **객체에 대한 알람을 설정**하는 예제입니다.  
단일 및 다중 객체를 선택하거나 클릭 지점에 POI를 생성하여 알람 기능을 줄 수 있습니다. 추가적으로 알람 횟수, 속도, 유형을 편집할 수 있는 기능을 제공합니다.

## 다루는 기능

- `getAnalysis('Alarm')`로 얻은 알람 기능에 지도에서 선택한 객체와 클릭 지점 POI를 대상으로 등록하고, 알람 횟수·속도·유형을 바꿔 지도 표현이 달라지는 것을 확인합니다.

## 사전 조건

- 예제 데이터 서버에서 U3F 모델과 그룹 모델 레이어를 내려받을 수 있어야 합니다. 모델이 보이지 않으면 알람을 걸 대상도 선택할 수 없습니다.
- 이 예제는 공통 런타임의 위성 배경지도와 한국 고도 레이어를 사용합니다. 고도 레이어는 공통 런타임에서 한 번만 생성합니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 지도 도구에서 `분석` 버튼을 누릅니다. | 알람 편집 패널이 열립니다. |
| `단일 객체`를 선택하고 지도에서 건물을 클릭합니다. | 선택한 건물이 목록에 추가됩니다. 이름이 없는 건물에는 번호를 붙여 표시합니다. |
| 해당 행의 `알람`을 누른 뒤 `정지`를 누릅니다. | 해당 건물에만 알람이 실행되고, 정지하면 알람 직전 표시로 돌아갑니다. |
| `POI`를 선택하고 지도에서 위치를 클릭합니다. | 목록에서 깜박임, 크기 변경, 커서 중 한 가지를 고를 수 있습니다. |
| 단일·다중 건물 행의 `알람 타입`에서 `색상`, `외곽선`, `외곽선 파동`을 고릅니다. | 해당 행의 건물 강조 방식을 지정합니다. 목록이 갱신되어도 선택값이 유지됩니다. |
| `외곽선 파동`으로 알람을 시작합니다. | 외곽선을 깜박이지 않고 bounce 파동만 재생합니다. 횟수는 렌더링된 파동 주기, 속도는 파동 속도에 적용됩니다. |
| 알람 횟수·속도·유형을 바꾼 뒤 적용합니다. | 해당 대상의 알람 표현이 변경한 설정대로 다시 재생됩니다. |
| 건물 행의 `알람` 또는 체크한 행의 `선택알람`을 누릅니다. | 각 행에서 고른 강조 타입으로 알람이 실행됩니다. 이미 실행 중인 다른 행의 타입은 유지됩니다. |
| U3F 건물을 영역 검색해 다중 객체 그룹을 만들고 알람을 실행합니다. | 영역 검색에서 선택한 모델의 부분 선택 범위가 알람에도 유지됩니다. |
| 다중 객체 그룹의 `삭제`를 누릅니다. | 해당 그룹의 알람과 검색 영역이 제거됩니다. 다른 그룹의 검색 영역은 유지됩니다. |
| `전체알람정지`를 누릅니다. | 재생 중인 알람이 모두 멈춥니다. |
| 한 행의 `삭제` 또는 목록 위의 `전체삭제`를 누릅니다. | 해당 행 또는 전체 알람이 목록과 지도에서 제거됩니다. |
| `초기화`를 누릅니다. | 등록한 알람과 선택 상태가 모두 정리됩니다. |

## 관련 API

- `getAnalysis`: `'Alarm'` 분석 기능을 얻어 객체와 POI에 알람을 등록하고 해제합니다.
- `setModelSelectType`: 건물 알람의 강조 방식을 지정합니다. 파동은 `outline`과 `{mode: Union3D.effect.U3dObjectBarrier.MODE.BOUNCE}` 옵션을 함께 전달합니다.
- `create3DFModelLayer`, `createGroupLayer`: 알람 대상이 되는 U3F 모델과 그룹 모델 레이어를 만듭니다.
- `findModel`, `modelFlickerMode`: 건물이나 그룹을 현재 레이어에서 다시 찾아 해당 대상에 알람을 실행합니다.
- `alarmSetData`: POI의 알람 횟수와 속도, 표시 유형을 지정합니다.
- `stopAlarmById`, `removeAlarm`: 지정한 대상의 알람을 정지하거나 목록에서 제거합니다.
- `removeAllAlarm`: 등록한 알람을 모두 제거합니다.
