---
title: 오염 확산 예제
theme: pastel-glass-map
output: addonSpreadObject.html
editor: true
category: addon
summary: 시간대별 격자 수치를 파티클, 방향 화살표, 박스, 메쉬로 표시하고 지도에서 조회합니다.
tags: [오염 확산, 격자, 파티클, 시계열]
apis: [UAnalyParticle, UDefaultSource, U3dModelTilesLayer, U3dOverlay]
runtime:
  home: {longitude: 129.3396951369653, latitude: 35.49690302682818, height: 2000, duration: 2, pitch: 60}
  baseLayers: [satellite]
  terrain:
    enabled: true
    preset: korea
    options: {minLevel: 9, maxLevel: 15}
  commonUi: {imageLayerPanel: true, terrainLayerPanel: true}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
sources:
  - {id: main, path: ./addonSpreadObject.main.js, language: javascript, editable: true}
  - {id: ui, path: ./addonSpreadObject.ui.js, language: javascript, editable: true}
  - {id: html, path: ./addonSpreadObject.html, language: html, editable: true}
  - {id: css, path: ./addonSpreadObject.css, language: css, editable: true}
  - {id: api, path: ./addonSpreadObject.api.js, language: javascript, editable: false}
verification:
  scenarios:
    - id: sample-grid
      actions:
        - {type: click, selector: "#addonSpreadObject-create"}
        - {type: check, selector: "#addonSpreadObject-grid"}
        - {type: check, selector: "#addonSpreadObject-arrows"}
        - {type: check, selector: "#addonSpreadObject-boxes"}
        - {type: check, selector: "#addonSpreadObject-mesh"}
        - {type: select, selector: "#addonSpreadObject-target", value: "0"}
        - {type: click, selector: "#addonSpreadObject-start"}
        - {type: click, selector: "#addonSpreadObject-stop"}
      states:
        status: {type: element, selector: "#addonSpreadObject-status", properties: [text]}
        meshControls: {type: element, selector: "#addonSpreadObject-mesh-controls", properties: [visible]}
        selected: {type: element, selector: "#addonSpreadObject-target", properties: [value]}
      expect:
        status: {text: 확산 정지}
        meshControls: {visible: true}
        selected: {value: "0"}
    - id: recreate-as-grid
      actions:
        - {type: click, selector: "#addonSpreadObject-create"}
        - {type: check, selector: "input[name='addonSpreadObject-json-mode'][value='grid']"}
        - {type: click, selector: "#addonSpreadObject-apply-json"}
      states:
        status: {type: element, selector: "#addonSpreadObject-status", properties: [text]}
        targets: {type: element, selector: "#addonSpreadObject-target option", properties: [count]}
      expect:
        status: {text: 격자 모드 · 1개 데이터 생성}
        targets: {count: 2}
    - id: invalid-json
      actions:
        - {type: click, selector: "#addonSpreadObject-create"}
        - {type: fill, selector: "#addonSpreadObject-json", value: "["}
        - {type: click, selector: "#addonSpreadObject-apply-json"}
      states:
        status: {type: element, selector: "#addonSpreadObject-status", properties: [text]}
        playback: {type: element, selector: "#addonSpreadObject-start", properties: [disabled]}
      expect:
        status: {text: 올바른 JSON 배열을 입력하세요.}
        playback: {disabled: false}
---

# 오염 확산 예제

울산 배경 지도에서 시점별 격자 수치를 확산과 격자 모드로 비교합니다. 같은 데이터를 파티클이나 높이를 가진 3D 표면으로 표시할 수 있습니다.

## 다루는 기능

GESpreadObject 모듈을 로드한 뒤 UAnalyParticle을 초기화하여 격자 데이터로 파티클을 만들고, 표시 시간과 재생을 제어합니다. 격자 경계, 방향, 박스를 겹쳐 셀 배치를 확인하고, 메쉬에서 선택한 지점의 수치와 조회 범위를 확인할 수 있습니다.

{{example-code:spread.load}}

## 사전 조건

처음 지도는 울산으로 이동합니다. 기본 격자 데이터는 SDK에 포함됩니다. 위성영상, 지형, 울산 3D Tiles 및 파티클 이미지 표시에는 각 데이터 주소에 연결할 수 있어야 합니다.

직접 입력할 경우 격자 객체의 JSON 배열을 사용합니다. 각 격자의 셀 수는 width 곱하기 height와 같아야 합니다. originX와 originY는 기준점의 경도와 위도입니다. 시점이 여러 개면 time을 초 단위로 오름차순 입력합니다. 샘플 그리드를 생성하면 입력란에서 전체 형식을 확인할 수 있습니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 확산 또는 격자 모드를 고르고 샘플 그리드 생성 | 선택한 방식으로 파티클을 표시하고 샘플 JSON을 입력란에 채웁니다. |
| 시작·정지를 누르거나 시간 슬라이더 이동 | 파티클 재생을 제어하고 해당 시간의 표시를 확인합니다. |
| 색상 범례 수정 | 파티클과 박스의 수치 구간 색상을 바꿉니다. |
| 격자 경계·데이터 방향·격자 박스 켜기 | 선택한 객체가 지도에 겹쳐 표시됩니다. 방향과 박스는 데이터별로 골라 표시할 수 있습니다. |
| 격자 메쉬 켜고 표시 범위 또는 불투명도 변경 | 수치 표면의 높이 범위나 불투명도를 바꿉니다. 변형 재생을 누르면 선택 범위를 순서대로 표시합니다. |
| 격자 메쉬의 지도 지점 클릭 | 선택 범위를 강조하고, 클릭 지점 값과 범위의 최솟값·최댓값을 오버레이에 표시합니다. |

## 관련 API

- **UAnalyParticle.initialize(), active()**로 파티클을 생성하고 활성화합니다.
- 확장에서 제공하는 **createGridArrowHelper(), createGridBox()**는 파티클과 독립적으로 격자 데이터를 표시합니다.
- **createGridMesh(), getGridMeshDataAtPosition(), createRangeHelper()**로 수치 표면과 조회 범위를 만들고 U3dOverlay로 결과를 표시합니다.

{{example-code:spread.particles}}

{{example-code:spread.select}}
