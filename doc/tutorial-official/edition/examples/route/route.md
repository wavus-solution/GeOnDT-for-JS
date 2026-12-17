---
title: "경로 모의주행 시뮬레이션"
theme: pastel-glass-map
output: route.html
editor: true
category: simulation
summary: "사용자가 화면에 그린 경로를 따라 모의주행을 시뮬레이션하는 예제입니다. 경로 그리기 버튼을 누르고 화면을 클릭해 주행 경로를 생성하고 시작 버튼으로 주행을 시작합니다. 주행시점 높이와 각도, 속도, 경로 색/투..."
tags: []
apis:
  - "addLayer"
  - "create3DFModelLayer"
  - "createGroupLayer"
  - "disableCameraPan"
  - "disableCameraZoom"
  - "getAnalysis"
  - "getCameraState"
  - "off"
  - "on"
  - "setGeoCenterToOverviewMap"
  - "setHomePosition"
  - "setPanMode"
  - "setRotationOverviewMap"
  - "showLayer"
  - "U3dAPP"
  - "U3dHeightXYZLayer"
  - "U3dImageXYZLayer"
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
  - {id: main, path: ./route.main.js, language: javascript, editable: true}
  - {id: ui, path: ./route.ui.js, language: javascript, editable: true}
  - {id: html, path: ./route.html, language: html, editable: true}
  - {id: css, path: ./route.css, language: css, editable: true}
imports: []
featured: false
migrationSource: route.html
migrationFingerprint: 0c679d98a006315e56b8ab4806528004273856fca8224630c078d8be75d84c18
dependencies: []
---

# 경로 모의주행 시뮬레이션

사용자가 화면에 그린 **경로를 따라 모의주행을 시뮬레이션**하는 예제입니다.  
경로 그리기 버튼을 누르고 화면을 클릭해 주행 경로를 생성하고 시작 버튼으로 주행을 시작합니다. 주행시점 높이와 각도, 속도, 경로 색/투명도/두께를 설정하는 기능도 제공합니다.
