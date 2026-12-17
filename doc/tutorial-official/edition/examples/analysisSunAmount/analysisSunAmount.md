---
title: "일조량 분석"
theme: pastel-glass-map
output: analysisSunAmount.html
editor: true
category: analysis
summary: "지점이나 영역을 추가해 일조 시간을 분석하고 색상과 시간대별 결과를 확인합니다. 기존 결과를 유지하며 새 지점만 분석하고, 라벨 표시와 결과 삭제를 조절합니다."
tags: []
apis:
  - "addLayer"
  - "addPOI"
  - "analySunAmount"
  - "closestPointAtPixel"
  - "create3DFModelLayer"
  - "createGroupLayer"
  - "createloadingBar"
  - "createPromise"
  - "endAnalySunAmount"
  - "endloadingBar"
  - "geographicToVector3"
  - "getAnalysis"
  - "getCameraState"
  - "getParameter"
  - "getRenderHeightAtPoint"
  - "getTimeSun"
  - "getTimeSunrise"
  - "getTimeSunset"
  - "isShadowAtTime"
  - "loadingBar"
  - "on"
  - "removeAnalySunAmount"
  - "removePOI"
  - "setGeoCenterToOverviewMap"
  - "setHomePosition"
  - "setNameBaseLayer"
  - "setRotationOverviewMap"
  - "setSunShineMode"
  - "setTimeSun"
  - "setUpdateDate"
  - "showLayer"
  - "U3dAPP"
  - "U3dHeightXYZLayer"
  - "U3dImageXYZLayer"
  - "U3dPOI"
  - "UDraw"
  - "unkey"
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
  - {id: main, path: ./analysisSunAmount.main.js, language: javascript, editable: true}
  - {id: ui, path: ./analysisSunAmount.ui.js, language: javascript, editable: true}
  - {id: html, path: ./analysisSunAmount.html, language: html, editable: true}
  - {id: css, path: ./analysisSunAmount.css, language: css, editable: true}
imports: []
featured: false
migrationSource: analysisSunAmount.html
migrationFingerprint: 6b9e340c8ae970e7158ec99e8c79f6232ff9a11dc03085c2345499806504d438
dependencies: []
---

# 일조량 분석

## 다루는 기능

- 지점 선택과 다각형 영역의 격자점 생성
- 지정한 날짜·시간 구간의 일조량과 연속 일조 시간대 확인
- 기존 점과 결과를 유지하며 새 지점만 추가 분석
- 날짜·시간 슬라이더와 일출·일몰·현재 시간으로 그림자 미리보기
- 분석점 라벨 일괄 표시·숨김과 결과별 삭제·전체 초기화

## 사전 조건

유효한 GeOnDT 라이선스와 WebGL 지원 브라우저가 필요합니다. 배경지도·한반도 지형·U3F 건물은 외부 데이터 서버에서 불러옵니다. 선택할 위치의 지형과 건물이 로드된 뒤 분석하세요. 데이터가 없거나 서버에 연결할 수 없으면 실제 표면과 분석 결과를 확인할 수 없습니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| ‘지점 선택’으로 지도에서 위치를 클릭합니다. | 새 마커를 추가하고 현재 날짜·시간 설정으로 자동 분석해 결과 표에 한 행을 추가하고 지도에 분석 색상을 표시합니다. 기존 점과 결과는 유지합니다. |
| 분석이 실패한 뒤 ‘새 지점 분석’을 누릅니다. | 분석 대기 목록에 남은 지점을 다시 분석합니다. |
| ‘영역 그리기’로 세 지점 이상을 클릭하고 더블클릭해 마칩니다. | 영역 안의 새 격자점을 추가하고 아직 분석하지 않은 지점을 자동 분석합니다. 이전 영역의 점과 결과도 유지합니다. |
| 분석 시간을 바꾼 뒤 새 지점을 추가합니다. | 새 지점에 현재 시간 설정을 적용합니다. 기존 결과의 ‘상세’에는 원래 분석 범위가 표시됩니다. |
| ‘그림자 미리보기’를 펼치고 날짜와 시간 슬라이더를 조절합니다. | 핸들과 현재 시각을 갱신하고 해당 시각의 그림자를 표시합니다. 기존 일조량 결과를 재계산하지 않습니다. |
| 일출·일몰·현재 시간 버튼을 누릅니다. | 미리보기 시각과 슬라이더 핸들을 함께 갱신합니다. |
| ‘분석 결과’ 제목을 누릅니다. | 결과 영역을 접거나 펼칩니다. 접어도 분석 결과는 유지됩니다. |
| 결과 목록 안에서 스크롤합니다. | 표의 열 제목을 보면서 다른 지점의 결과를 확인합니다. |
| ‘분석점 라벨 표시’를 끄거나 켭니다. | 기존 점과 이후 추가하는 점의 라벨을 함께 숨기거나 표시합니다. 마커와 분석 색상은 유지합니다. |
| 결과 표에서 지점의 ‘상세’를 누릅니다. | 분석 범위와 연속 일조 시간대를 펼칩니다. 총 일조량(분)은 표에서 바로 확인할 수 있습니다. |
| 결과 표에서 지점의 ‘삭제’를 누릅니다. | 해당 점의 마커·분석 색상·결과 행을 지웁니다. 다른 결과는 유지합니다. |
| ‘전체 초기화’를 누릅니다. | 모든 점·분석 색상·결과를 지우고 지도 이동 모드로 돌아갑니다. 실행을 기다리던 삭제 지점은 다시 표시하지 않습니다. |

분석 중 지점을 선택하거나 영역을 확정하면 현재 실행이 끝난 뒤 추가 지점을 분석합니다.

## 관련 API

- `UDraw.setGeometryType('Polygon')`, `UDraw.on('end', ...)`: 영역 입력과 확정
- `U3dApp.closestPointAtPixel()`, `U3dApp.getRenderHeightAtPoint()`: 지점과 영역 격자의 월드 위치 조회
- `U3dPOI.getParameter().position`, `U3dApp.vector3ToGeoGraphic()`: 원본 월드 좌표를 위경도와 실제 높이로 변환해 분석에 전달
- `U3dApp.analySunAmount()`: 연속 일조 시간대 계산과 색상 표출
- `U3dApp.setTimeSun()`, `getTimeSunrise()`, `getTimeSunset()`, `isShadowAtTime()`: 시각별 그림자 미리보기
- `U3dPOI.labelPoi.visible`, `U3dApp.setUpdateDate()`: 라벨 표시 상태 반영
- `U3dApp.removeAnalySunAmount()`, `endAnalySunAmount()`, `removePOI()`: 개별 결과와 전체 결과 정리
