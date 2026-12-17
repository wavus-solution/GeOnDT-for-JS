---
title: "이미지 레이어"
theme: pastel-glass-map
output: imageLayers.html
editor: true
category: image
summary: "Main에서 이미지 레이어를 직접 생성·추가·표시하고 렌더 순서를 조절하는 예제입니다."
tags: []
apis:
  - "U3dImageXYZLayer"
  - "addLayer"
  - "showLayer"
  - "setNameBaseLayer"
  - "getRenderOrder"
  - "setRenderOrder"
  - "removeLayer"
runtime:
  home: {longitude: 126.9395, latitude: 37.52, height: 450, duration: 2, pitch: 60}
  baseLayers: []
  terrain: {enabled: false}
  commonUi: {imageLayerPanel: false, terrainLayerPanel: false}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
sources:
  - {id: main, path: ./imageLayers.main.js, language: javascript, editable: true}
  - {id: ui, path: ./imageLayers.ui.js, language: javascript, editable: true}
  - {id: html, path: ./imageLayers.html, language: html, editable: true}
  - {id: css, path: ./imageLayers.css, language: css, editable: true}
imports: []
featured: false
migrationSource: imageLayers.html
migrationFingerprint: 98ef2b18134b354e2c7146c52dbbb68a8ac2c0e63763a9398860b8d7b33eb4c6
dependencies: []
---

# 이미지 레이어

`imageLayers.main.js`에서 이미지 레이어를 직접 생성하고 지도에 추가·표시하는 예제입니다. 배경지도 탭에서 표시 상태와 겹치는 순서를 비교할 수 있습니다.

## 다루는 기능

- VWorld Satellite, VWorld Base, VWorld Hybrid, OpenStreetMap, Google 배경지도를 켜고 끕니다.
- `new GeOnDT.image.U3dImageXYZLayer(...)`, `app.addLayer(...)`, `app.showLayer(...)`의 실제 실행 코드를 Main에서 확인합니다.
- 각 이미지 레이어의 현재 렌더 순서를 확인하고 수정합니다.

## 사전 조건

선택한 배경지도 서버에 접근할 수 있어야 합니다. 처음에는 VWorld Satellite가 표시됩니다.

## 조작 및 예상 결과

1. 배경지도 패널에서 비교할 이미지 레이어를 두 개 이상 켭니다.
2. 각 체크박스 아래의 **렌더 순서**에 Main에서 생성한 레이어의 현재 값이 표시됩니다.
3. 숫자를 수정하면 즉시 반영되며, 같은 위치에서는 렌더 순서가 큰 레이어가 위에 표시됩니다.

## 관련 API

- `U3dImageXYZLayer(options)`: XYZ 이미지 레이어를 생성합니다.
- `addLayer(layer)`: 생성한 레이어를 지도에 추가합니다.
- `showLayer(name, visible)`: 레이어를 표시하거나 숨깁니다.
- `setNameBaseLayer(name)`: 기준 이미지 레이어를 지정합니다.
- `getRenderOrder()`: 이미지 레이어의 현재 렌더 순서를 조회합니다.
- `setRenderOrder(value)`: 이미지 레이어의 렌더 순서를 변경합니다.
- `removeLayer(name)`: 예제가 만든 레이어를 제거하고 해제합니다.
