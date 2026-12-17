---
title: 고도·심도 측정
theme: pastel-glass-map
output: analysisDepth.html
editor: true
category: analysis
summary: 지도 클릭과 위경도 좌표 입력으로 지점 고도·심도와 구간 직선거리를 측정합니다.
tags: [고도, 심도, 거리, 지하시설, WFS, U3F]
apis: [UAnalyDepth, UAnalyDepth.active, UAnalyDepth.setType, UAnalyDepth.setLabelVisibility, UAnalyDepth.setIntersectTarget, UAnalyDepth.getResultFromCoordinate, UAnalyDepth.getDistanceList, UAnalyDepth.getDistanceObject, U3dModelWFSLayer]
runtime:
  app: {methodheight: '1_0'}
  home: {longitude: 129.146, latitude: 35.162, height: 435, duration: 2, pitch: 45}
  baseLayers: [satellite]
  terrain: {enabled: true, preset: korea}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
verification:
  legacyUrl: /tutorial-official/examples/analysisDepth/analysisDepth.baseline.html
  scenarios:
    - id: initial-settings
      states:
        guide: {type: element, selector: {legacy: '.basic:checked', edition: '[data-depth-type][aria-pressed="true"]'}, properties: [value]}
        label: {type: element, selector: {legacy: '.showLabel[value="bottom"]', edition: '[data-depth-label="0"]'}, properties: [checked]}
      compare: [guide, label]
      expect:
        guide: {value: extensions}
        label: {checked: true}
    - id: toggle-label
      actions:
        - {type: click, targets: [legacy], selector: '#analy-bnt'}
        - {type: uncheck, selector: {legacy: '.showLabel[value="bottom"]', edition: '[data-depth-label="0"]'}}
      states:
        label: {type: element, selector: {legacy: '.showLabel[value="bottom"]', edition: '[data-depth-label="0"]'}, properties: [checked]}
      compare: [label]
      expect:
        label: {checked: false}
sources:
  - {id: main, path: ./analysisDepth.main.js, language: javascript, editable: true}
  - {id: ui, path: ./analysisDepth.ui.js, language: javascript, editable: true}
  - {id: api, path: ./analysisDepth.api.js, language: javascript, editable: false}
  - {id: html, path: ./analysisDepth.html, language: html, editable: true}
  - {id: css, path: ./analysisDepth.css, language: css, editable: true}
featured: true
migrationSource: analysisDepth.html
---

# 고도·심도 측정

지도에서 여러 지점을 클릭하거나 두 지점의 위경도·높이를 입력해 고도와 심도, 지점 사이의 직선거리를 확인합니다. 부산 건물과 지하시설 레이어, 지하 보기와 영상·모델 불투명도 설정을 함께 제공합니다.

## 다루는 기능

- UAnalyDepth의 확장형·기본형 가이드라인으로 클릭 측정합니다.
- 두 지점의 경도·위도·높이를 입력해 측정을 추가합니다.
- 지형 고도·지형과의 높이 차·지점 고도·구간 거리 라벨을 전환합니다.
- 기본 대상 또는 표시 중인 부산 U3F·지하시설 WFS만 클릭 대상으로 지정합니다.
- 측정별 지점 좌표와 거리·높이를 확인하고 개별 삭제하거나 전체 지웁니다.
- 부산 U3F와 네 종류의 WFS 레이어를 생성·표시하며 지하 보기와 불투명도를 조절합니다.

## 사전 조건

GeOnDT 라이선스와 WebGL 지원 브라우저가 필요합니다. 배경 영상과 한반도 지형은 공통 런타임이 생성합니다. 모델은 외부 서버에서 가져오며 확대 수준 17 이상에서 현재 지도 범위의 데이터를 요청합니다. 레이어의 ‘준비됨’은 설정 준비 상태이며 실제 모델이 로드되었다는 뜻은 아닙니다. 데이터가 없거나 서버 연결이 제한되면 모델 측정 결과를 얻지 못할 수 있습니다. 기본 대상과 좌표 입력 측정은 모델 서버가 없어도 사용할 수 있습니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| ‘측정 시작’을 누르고 지도를 클릭한 뒤 더블클릭합니다. | 측정을 완료하고 결과를 추가합니다. 지도 이동 모드로 돌아가며 완료한 표시는 유지합니다. |
| 측정 중 선택한 클릭 대상 이외의 곳을 누릅니다. | ‘클릭 대상’ 옆에 붉은 안내를 표시합니다. 올바른 대상 클릭·대상 변경·측정 종료 시 안내를 지웁니다. |
| ‘측정 취소’를 누릅니다. | 진행 중 입력만 지우고 완료한 측정은 유지합니다. |
| 가이드라인의 확장형·기본형 토글 버튼을 누릅니다. | 다음 입력과 진행 중 측정에 해당 방식을 사용합니다. 완료한 측정 유형은 유지합니다. |
| 네 종류의 라벨을 체크하거나 해제합니다. | 진행 중·완료한 측정의 해당 라벨을 표시하거나 숨깁니다. |
| ‘좌표로 측정’을 펼쳐 여섯 값을 입력하고 추가합니다. | 별도의 측정 결과를 추가합니다. 빈 값·숫자 아님·범위를 벗어난 위경도는 오류로 안내합니다. |
| 결과를 펼치고 ‘삭제’를 누릅니다. | 해당 측정의 표시와 결과만 제거합니다. |
| ‘전체 지우기’를 누릅니다. | 진행 중 입력과 이 예제의 완료 결과를 지웁니다. 모델과 지도 설정은 유지합니다. |
| ‘모델’ 패널에서 레이어를 체크·해제합니다. | 해당 모델을 생성·표시하거나 숨깁니다. 모델 전용 클릭 대상에도 반영합니다. |
| ‘지하 보기’를 켜고 영상 불투명도를 낮춥니다. | 지하시설을 살펴보기 쉽게 표시합니다. 불투명도 적용 체크를 꺼두면 슬라이더 설정을 사용하지 않습니다. |

좌표는 EPSG:4326의 경도·위도이며 높이와 거리는 m입니다. 경도는 -180~180, 위도는 -90 초과~90 미만의 유한한 숫자를 받습니다. 확장형은 지형과의 높이 차를 함께 계산하고 음수 값은 지형 아래를 뜻합니다. 기본형의 지형 관련 값은 ‘—’로 표시합니다. 구간 거리는 지점을 잇는 직선거리이며 지표면을 따라가는 거리가 아닙니다. 지형 데이터 준비 상태에 따라 지형 높이와의 차가 달라질 수 있습니다.

모델 전용 클릭 대상을 선택한 상태에서는 표시되고 준비된 해당 레이어가 있어야 측정을 시작합니다. 지하시설 고도 보정은 기존 예제와 동일하게 공사구간 -20m, 배수설비 -30m, 하수폐관의 지역 코드별 -20/-30m, 하수관거 정점 -20m를 사용합니다. 실제 시설의 정확한 매설 깊이를 보장하는 값은 아닙니다.

도움말(Guide)을 켜고 측정·클릭 대상·좌표 입력·라벨·모델·불투명도·삭제에 마우스를 올리거나 포커스하면 해당 API와 실제 코드를 볼 수 있습니다. 코드 편집기 재실행과 예제 종료 시 이 예제가 만든 분석·레이어·표시 자원을 정리하고 원래 지하 보기와 불투명도 설정을 복원합니다.

## 관련 API

측정별 전용 분석을 만들어 결과가 섞이지 않게 합니다. end 이벤트 처리 이후 입력을 중단하고 getDistanceList()와 getDistanceObject()로 완료 결과를 읽습니다.

{{example-code:main:depth.create}}

분석을 준비한 뒤 active()로 입력을 시작합니다. 가이드라인과 라벨의 도움말 코드는 현재 선택값을 반영하며, ‘코드에서 보기’로 실제 호출부를 확인할 수 있습니다.

{{example-code:main:depth.start}}

{{example-code:main:depth.type}}

{{example-code:main:depth.labels}}

위경도 입력은 검증한 뒤 getResultFromCoordinate()에 두 지점을 전달합니다.

{{example-code:main:depth.coordinates}}

모델 대상은 레이어 장면으로 제한합니다. 빈 배열은 모델이 숨겨진 뒤 지형을 대신 선택하는 것을 막습니다.

{{example-code:main:depth.target}}

부산 U3F와 WFS 지하시설 생성은 예제 본문에서 관리합니다.

{{example-code:main:depth.layers}}

불투명도 적용 여부와 값은 별도 설정입니다.

{{example-code:main:depth.opacity}}
