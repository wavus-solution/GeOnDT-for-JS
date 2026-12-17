---
title: "지표면 편집"
theme: pastel-glass-map
output: customLand.html
editor: true
category: analysis
summary: "영역 편집과 드래그, 높이기·낮추기·다듬기 브러시로 지표면을 편집하고 지형 목록에서 결과를 관리합니다."
tags: []
apis:
  - "activeAnalysis"
  - "addOverlay"
  - "clearAnalysis"
  - "createDebugCanvas"
  - "deactiveAnalysis"
  - "disableCameraMove"
  - "flyTo"
  - "getAnalysis"
  - "intersectAtPixel"
  - "on"
  - "pixelToGeographic"
  - "removeOverlay"
  - "U3dAPP"
  - "U3dOverlay"
  - "UDxfParser"
  - "vector3ToGeoGraphic"
runtime:
  home: {longitude: 126.9395, latitude: 37.52, height: 450, duration: 2, pitch: 60}
  layers:
    available: [satellite, base, hybrid, osm, google, korea_terrain]
    visible: [satellite, korea_terrain]
    base: satellite
  terrain:
    enabled: true
    preset: korea
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
sources:
  - {id: main, path: ./customLand.main.js, language: javascript, editable: true}
  - {id: ui, path: ./customLand.ui.js, language: javascript, editable: true}
  - {id: html, path: ./customLand.html, language: html, editable: true}
  - {id: css, path: ./customLand.css, language: css, editable: true}
imports: []
featured: false
migrationSource: customLand.html
migrationFingerprint: e60762f4a0170e52e2a4807833ef602342943787b64a63ff8975946f36e7cbae
dependencies: []
---

# 지표면 편집

## 다루는 기능

영역 편집과 드래그, 브러시로 지표면의 높이를 바꿉니다. 영역 편집에서는 경사면을 추가하고 편집 전후의 토공량을 계산할 수 있습니다.

## 사전 조건

예제 시작 시 위성 배경지도와 한반도 지형이 켜집니다. 지도와 지형이 표시되면 편집 도구를 선택합니다. DXF 파일을 가져올 때는 예제에서 사용하는 좌표계인 EPSG:5179에 맞춰야 합니다.

## 조작 및 예상 결과

- **편집 모드**에서 영역 편집, 동적 편집, 높이기·낮추기·다듬기 브러시를 선택합니다. 영역 편집은 지도에 꼭짓점을 찍고 더블클릭해 영역을 닫습니다. 동적 편집은 드래그한 곳을 입력한 해발 높이로 맞춥니다.
- **다듬기 브러시**는 주변 높이를 이용해 각진 부분을 완만하게 합니다. 기본 강도는 0.1입니다.
- **지형 목록**에서 영역 편집의 높이·기울기와 동적 편집의 높이를 수정하거나 확정된 편집을 항목별로 삭제합니다. DXF 영역도 가져올 수 있습니다.
- **편집 저장**을 누르면 확정된 편집 상태가 `customLand-edits.json`으로 다운로드됩니다. **저장본 불러오기**를 눌러 파일을 선택하거나 해당 버튼 위에 JSON 파일을 놓으면 현재 편집 상태를 저장본으로 교체합니다.
- 실행 취소와 다시 실행은 두 탭의 하단에서 사용할 수 있습니다.

## 관련 API

- `UAnalyCustomLand.addCustomLand()`와 `getVolume()`으로 편집 영역을 등록하고 토공량을 구합니다.
- `UAnalyCustomLand.setDynamicEditInput()`과 `setBrushInput()`으로 지도에서 드래그와 브러시 입력을 처리합니다.
- `getTerrainEditor()`로 얻은 편집기에서 `undo()`, `redo()`, `exportState()`, `importState()`를 호출해 편집 이력과 저장본을 관리합니다.

## 고정 조건으로 반복 분석

예제 로딩이 끝난 뒤 개발자 도구 콘솔에서 `await window.test()`를 실행합니다.

- 중심: 여의도 부근 경도 126.9395°, 위도 37.52°
- 면적: 실제 지상 약 200,000m²(0.2km²)인 정사각형(한 변 약 447m)
- ID·이름: `test`, 높이: 100m
- 경사면 추가 분석: 사용, 기울기: 1, 경사면 내부 생성: 사용하지 않음

기존 `test` 지형을 교체하고 분석 결과를 반환하며, 원본·편집 부피, 일반·경사면 토공량과 전체 소요 시간(ms)을 콘솔에 출력합니다. 소요 시간은 기존 `test` 삭제 후 추가 요청부터 토공량 분석 완료까지이며, DEM 데이터 대기를 포함합니다.

카메라 위치·LOD와 타일 로딩 상태를 맞춘 뒤 호출하면 비교하기 좋습니다. 분석 중에는 재호출할 수 없습니다.
