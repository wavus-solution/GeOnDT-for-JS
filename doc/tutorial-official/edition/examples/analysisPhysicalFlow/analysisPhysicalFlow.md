---
title: "물리적 흐름 시뮬레이션"
theme: pastel-glass-map
output: analysisPhysicalFlow.html
editor: true
category: simulation
summary: "유체의 흐름을 물리적으로 시뮬레이션하여 출력하고 관련 정보들을 분석하는 예제입니다."
tags: []
apis:
  - "closestPointAtPixel"
  - "create3DFModelLayer"
  - "createGroupLayer"
  - "createloadingBar"
  - "createPromise"
  - "endloadingBar"
  - "getAnalysis"
  - "getCameraState"
  - "loadingBar"
  - "on"
  - "setGeoCenterToOverviewMap"
  - "setHomePosition"
  - "setNameBaseLayer"
  - "setRotationOverviewMap"
  - "showLayer"
  - "U3dAPP"
  - "unkey"
  - "updateHomePosition"
runtime:
  home: {longitude: 126.9395, latitude: 37.52, height: 450, duration: 2, pitch: 60}
  baseLayers: []
  terrain: {enabled: false}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
sources:
  - {id: main, path: ./analysisPhysicalFlow.main.js, language: javascript, editable: true}
  - {id: ui, path: ./analysisPhysicalFlow.ui.js, language: javascript, editable: true}
  - {id: html, path: ./analysisPhysicalFlow.html, language: html, editable: true}
  - {id: css, path: ./analysisPhysicalFlow.css, language: css, editable: true}
imports: []
featured: false
migrationSource: analysisPhysicalFlow.html
migrationFingerprint: b789aaa766b118f884aead0eaa06f705b5b75e4695bedd6614baa5492e0e03d6
dependencies: []
---

# 물리적 흐름 시뮬레이션

유체의 흐름을 물리적으로 시뮬레이션하여 출력하고 관련 정보들을 분석하는 예제입니다.
