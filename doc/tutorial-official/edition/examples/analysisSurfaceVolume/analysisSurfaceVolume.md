---
title: 표면 체적 분석
theme: pastel-glass-map
output: analysisSurfaceVolume.html
editor: true
category: analysis
summary: 다각형 영역의 상부 표면과 기준면을 비교하고 절토량·성토량과 격자 결과를 확인합니다.
tags: [표면 체적, 절토, 성토, 기준면, 격자, SurfaceVolume]
apis: [UAnalySurfaceVolume, UAnalySurfaceVolume.startDraw, UAnalySurfaceVolume.addVolumeArea, UAnalySurfaceVolume.runAnalysis, UAnalySurfaceVolume.cancelCompute, UAnalySurfaceVolume.getResult, UAnalySurfaceVolume.removeVolumeAreaById, UAnalySurfaceVolume.getParam, UAnalySurfaceVolume.loadParam]
runtime:
  home: {longitude: 126.9395, latitude: 37.52, height: 450, duration: 2, pitch: 60}
  baseLayers: [satellite]
  terrain: {enabled: true, preset: korea}
  modelLayers:
    - preset: seoul_u3f
      visible: false
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
verification:
  legacyUrl: /tutorial-official/examples/analysisSurfaceVolume/analysisSurfaceVolume.baseline.html
  scenarios:
    - id: initial-panel
      actions:
        - {type: click, targets: [legacy], selector: "#analy-bnt"}
      states:
        panel: {type: element, selector: {legacy: "#analy-popup", edition: "#surface-volume-panel"}, properties: [visible]}
        height: {type: element, selector: "#referenceHeight", properties: [value]}
      compare: [height]
      expect:
        panel: {visible: true}
        height: {value: "100"}
    - id: reset
      actions:
        - {type: click, targets: [legacy], selector: "#analy-bnt"}
        - {type: click, selector: ".btn-remove-all"}
      states:
        list: {type: element, selector: ".surface-volume-list", properties: [text]}
      compare: [list]
      expect:
        list: {text: "표면 체적 분석 내용이 없습니다."}
sources:
  - {id: main, path: ./analysisSurfaceVolume.main.js, language: javascript, editable: true}
  - {id: ui, path: ./analysisSurfaceVolume.ui.js, language: javascript, editable: true}
  - {id: api, path: ./analysisSurfaceVolume.api.js, language: javascript, editable: false}
  - {id: html, path: ./analysisSurfaceVolume.html, language: html, editable: true}
  - {id: css, path: ./analysisSurfaceVolume.css, language: css, editable: true}
featured: true
migrationSource: analysisSurfaceVolume.html
---

# 표면 체적 분석

다각형 영역 안의 기준면에 가까운 대상 모델 표면을 격자로 샘플링하고 기준면과 비교합니다. 수평 면적·표면적·절토량·성토량·높이 범위와 유효 격자 비율을 함께 확인합니다.

## 다루는 기능

- 분석 대상과 기준면, 격자 해상도·최대 개수·표면 판정을 설정합니다.
- 지도에 다각형을 그린 뒤 이름을 지정하여 계산합니다. 계산 진행률과 취소를 지원합니다.
- 경계·격자·높이 Heatmap·절토/성토 수직선·기준면 시각화를 각각 표시하거나 숨깁니다.
- 완료한 영역의 설정 변경·재계산·개별 삭제·전체 초기화 및 설정 저장·불러오기를 제공합니다.
- 설정 분류를 펼치고 접을 수 있으며 결과는 별도 우측 패널에서 확인합니다.

## 사전 조건

WebGL 지원 브라우저와 GeOnDT 라이선스가 필요합니다. 기본 대상인 3D Tiles, 선택 가능한 서울 U3F·WFS 모델과 지형은 외부 데이터 서버를 사용합니다. 준비 오류가 표시되면 서버 연결을 확인하거나 코드 편집기에서 준비한 Object3D를 대상으로 지정하십시오.

대상 이름은 지도에 등록된 레이어 이름입니다. 기본값 `surface_volume_target`은 예제가 준비하는 3D Tiles이며, `seoul_u3f`는 공통 서울 U3F, `WFSModelLayer_1`은 건물 WFS입니다. 다른 등록 레이어 이름도 입력할 수 있습니다.

저장한 Object3D 분석을 불러올 때도 같은 변수에 현재 객체를 먼저 지정해야 합니다.

Object3D 모드는 개발자가 `window.surfaceVolumeTarget`에 할당한 Mesh 또는 Group을 사용합니다. 이 객체의 소유권은 예제가 가져오지 않습니다.

초기 3D Tiles는 페이지를 열 때 생성·표시하고 해당 범위로 이동합니다. 공통 ‘모델’ 패널에서 서울 U3F·부피 분석 대상 3D Tiles·WFS 모델을 켜거나 끕니다. WFS는 처음 켤 때 생성합니다. 표시한 모델은 분석 대상으로 선택되며, ‘3D Tiles 위치로 이동’으로 초기 대상에 돌아갈 수 있습니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 대상 및 기준면을 선택합니다. | 대상 모델과 비교할 고도 또는 표면을 지정합니다. |
| ‘영역 그리기’를 누르고 세 점 이상을 클릭한 뒤 더블클릭합니다. | 입력한 영역의 이름과 확인·취소 창이 표시됩니다. |
| 이름을 입력하고 확인합니다. | 계산 진행률과 완료 결과가 표시됩니다. |
| 결과 패널에서 시각화 버튼을 누릅니다. | 해당 영역의 경계·격자·Heatmap·수직선·기준면을 조작합니다. |
| 영역의 격자 크기를 수정하고 재분석합니다. | 같은 영역의 격자 크기와 결과를 갱신하고 대상·기준면·스타일은 유지합니다. |
| 계산 취소 또는 개별 삭제를 누릅니다. | 해당 계산 또는 영역만 정리합니다. |
| 저장·불러오기를 누릅니다. | 로컬 저장소에 설정을 보관하거나 기존 영역을 교체하여 복원합니다. 복원 후 재분석이 필요합니다. |
| 전체 초기화를 누릅니다. | 이 예제가 만든 영역과 시각화를 정리합니다. |

선택한 화면과 켜진 가시화 항목은 밝은 청색, 미선택·꺼진 항목은 어두운 청색입니다. 각 가시화 버튼의 ‘켜짐/꺼짐’ 문구로도 상태를 확인할 수 있습니다. 전체 숨김·전체 표시·전체 제거는 아래의 별도 작업 줄에 있습니다.

격자 해상도가 작을수록 계산량이 늘어납니다. 먼저 작은 영역과 큰 격자 간격으로 확인하십시오. 표시한 체적은 대상 표면·기준면·격자 설정에 따른 추정값이며 실제 측량 결과를 대신하지 않습니다. 유효 격자가 적거나 경고가 있으면 대상 범위와 기준면을 확인하십시오.

## API Help

지도 위의 도움말(Guide)을 켜고 설정·버튼에 마우스를 올리거나 키보드로 초점을 옮기면 기능 설명과 실제 구현 소스를 확인할 수 있습니다. 동적으로 만들어지는 영역 입력창과 결과 목록, 공통 모델 패널과 코드 편집기 미리보기에서도 같은 Guide를 사용합니다.

### 대상과 기준면

새 영역은 setTarget() → setReferenceSurface() → setAnalysisOption()으로 검증한 설정을 사용합니다. 고정 고도는 지도 고도(m)의 수평 기준면, 영역 최저 평면은 영역 안에서 샘플링한 대상 표면의 최저 높이입니다. 지형·기준 모델 모드는 앱에 등록된 해당 레이어의 표면을 사용하므로 대상과 기준 레이어가 모두 준비되어야 합니다. 기준면 선택에 따라 Guide도 바뀝니다.

{{example-code:ui:surface.apply-settings}}

{{example-code:ui:surface.reference-options}}

### 입력과 계산 완료

startDraw() 뒤 drawEnd에서 좌표를 받아 이름·격자 입력창을 표시합니다. 분석 실행은 addVolumeArea()가 반환한 ID로 runAnalysis()를 호출하고 Promise 완료를 기다립니다. computeStart·progress·complete·cancel·error 이벤트로 진행 상태를 갱신하며 계산 결과와 영역에 저장한 가시화 옵션을 화면에 반영합니다. 그리기 종료는 stopDraw()로 입력만 중단하고, 입력창의 취소는 cancelDraw()로 임시 입력까지 정리합니다. 계산 취소는 cancelCompute(id)이며 영역 삭제와 구분됩니다.

{{example-code:ui:surface.draw}}

{{example-code:ui:surface.compute}}

{{example-code:ui:surface.events}}

### 계산 품질과 재분석

격자 크기는 미터 단위의 양수이며 작을수록 계산량이 증가합니다. 최대 격자 수를 넘으면 영역을 줄이거나 격자 크기를 키우세요. 표면 샘플은 기준면에서 +Z·-Z로 검사한 대상 중 더 가까운 표면을 선택합니다. 항상 가장 높은 지붕을 선택하지 않습니다. Face·Triangle 수평성 기준과 비정상 Surface 제외 여부를 조절하고 유효·누락 격자 및 커버리지를 함께 확인하세요.

현행 heightTolerance는 셀의 부호 있는 체적과 비교하는 절·성토 판정 허용값이며 높이(m)의 측정 오차가 아닙니다. 설정 패널 값은 새 영역에 적용됩니다. 기존 영역의 재분석은 editVolumeArea(id, {resolution})으로 격자 크기만 바꾸며 대상·기준면·표면 검증·스타일은 유지합니다.

{{example-code:ui:surface.recompute}}

### 결과와 가시화

getResult(id)는 계산 없이 기존 결과를 읽습니다. 면적은 m², 체적은 m³이며 기준면보다 높은 부분은 절토, 낮은 부분은 성토입니다. 낮은 커버리지와 누락 샘플·경고가 있으면 결과를 실제 체적 전체로 해석하지 마세요.

종류별 버튼은 getVisualization()으로 핸들을 조회하고 없으면 종류별 add API로 생성하며, 있으면 show()·hide()로 전환합니다. 전체 숨김은 핸들을 유지하고, 전체 제거는 가시화 자원만 해제합니다. 전체 표시는 기존 핸들만 표시하므로 제거한 가시화는 종류별 버튼으로 다시 생성해야 합니다. 영역 자체는 removeVolumeAreaById()로 삭제합니다.

{{example-code:ui:surface.visual-create}}

### 저장과 복원

getParam()의 설정 JSON은 로컬 저장소에 보관하며 원본 모델과 Object3D 자체를 포함하지 않습니다. loadParam(params, {replace:true, compute:false})은 현재 영역을 교체하고 결과를 자동 계산하지 않습니다. Object3D를 다시 연결하고 대상 레이어를 준비한 뒤 복원하며, 목록의 재분석으로 결과를 생성합니다.

{{example-code:ui:surface.load}}

## 관련 API

예제 전용 `UAnalySurfaceVolume`을 앱에 등록하여 사용합니다. 종료 시 입력·계산·시각화와 예제가 만든 대상 레이어를 정리하며 공통 지도·서울 U3F와 외부 Object3D는 해제하지 않습니다.

`getParam()`과 `loadParam()`은 분석 영역과 설정을 저장·복원하며 원본 모델 데이터를 함께 저장하지 않습니다.
