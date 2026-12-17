---
title: "3dTiles 모델 레이어"
theme: pastel-glass-map
output: 3dTilesModel.html
editor: true
category: model
summary: "3D 모델 레이어 중, 3D Tiles 모델 레이어를 화면에 출력하는 예제입니다. 전국, 마곡, 강남구, 고양시 건물 모델을 기본으로 제공하고 있으며, 서버에 등록된 건물 모델을 받아와 사용할 수 도 있습니다."
tags: []
apis:
  - "addLayer"
  - "fitLayerExtent"
  - "removeLayer"
  - "setCameraGeographicPosition"
  - "showLayer"
  - "U3dModelTilesLayer"
runtime:
  home: {longitude: 126.9395, latitude: 37.52, height: 450, duration: 2, pitch: 60}
  baseLayers: [satellite]
  terrain: {enabled: true, preset: korea, options: {maxLevel: 17}}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
sources:
  - {id: main, path: ./3dTilesModel.main.js, language: javascript, editable: true}
  - {id: html, path: ./3dTilesModel.html, language: html, editable: true}
  - {id: css, path: ./3dTilesModel.css, language: css, editable: true}
featured: false
migrationSource: 3dTilesModel.html
migrationFingerprint: 2a1bfa14366f90b6660624b7dc1c39b94cde440a6609bdd3e1dfa2e72d45adc5
dependencies: []
---

# 3dTiles 모델 레이어

3D 모델 레이어 중, **3D Tiles 모델 레이어를 화면에 출력**하는 예제입니다.  
전국, 마곡, 강남구, 고양시 건물 모델을 기본으로 제공하고 있으며, 서버에 등록된 건물 모델을 받아와 사용할 수 도 있습니다.

## 다루는 기능

`U3dModelTilesLayer`로 건물 데이터를 불러오고, `addLayer()`와 `showLayer()`로 지도에 추가하거나 표시 상태를 바꿉니다. `fitLayerExtent()`로 불러온 건물 영역을 확인하고, `removeLayer()`로 레이어를 삭제합니다.

## 사전 조건

외부 건물 데이터 서버에 접근할 수 있어야 하며, 서버 (마곡) 데이터에는 유효한 인증 키가 필요합니다. 위성영상과 지형은 `runtime.baseLayers`와 `runtime.terrain` 설정으로 공통 런타임에서 준비합니다. 처음에는 건물 레이어가 모두 꺼져 있습니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 건물 이름 또는 체크박스 클릭 | 해당 건물을 불러와 표시합니다. 처음 불러오면 건물 영역으로 이동합니다. |
| 체크 해제 | 해당 건물을 숨깁니다. 로딩 중 해제해도 완료 후 숨김 상태를 유지합니다. |
| 이동 클릭 | 해당 건물의 지정 위치로 카메라를 이동합니다. 체크 상태는 바뀌지 않습니다. |
| 삭제 클릭 | 해당 건물 레이어를 제거하고 체크를 해제합니다. 다시 체크하면 새로 불러옵니다. |
| 배경지도·지형·객체 선택 도구 사용 | 공통 도구로 지도와 선택 상태를 제어합니다. |

## 관련 API

| API | 역할 |
| --- | --- |
| `U3dModelTilesLayer` | 3D Tiles 건물 데이터를 불러옵니다. 초기화 완료는 `ready`로 기다립니다. |
| `addLayer()` | 준비한 건물 레이어를 지도에 등록합니다. |
| `showLayer()` | 등록한 건물 레이어의 표시 상태를 변경합니다. |
| `fitLayerExtent()` | 초기화가 완료된 건물 영역으로 이동합니다. |
| `setCameraGeographicPosition()` | 이동 버튼에서 지정한 위치로 카메라를 이동합니다. |
| `removeLayer()` | 예제가 등록한 건물 레이어를 제거합니다. |
