---
title: 단면 분석
theme: pastel-glass-map
output: analysisSection.html
editor: true
category: analysis
summary: 횡단면·종단면·원통·원반경 영역으로 건물과 지하시설물을 선택하고 결과를 확인합니다.
tags: [단면, 횡단면, 종단면, 원통, 지하시설물, WFS]
apis: [UAnalySection, UAnalySection.setType, UAnalySection.getFilteredList, UAnalySection.getFilteredObject, U3dModelWFSLayer]
runtime:
  home: {longitude: 129.155, latitude: 35.1596, height: 435, duration: 2, pitch: 45}
  baseLayers: [satellite]
  terrain: {enabled: true, preset: korea}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: true
  help: true
  loading: true
verification:
  scenarios:
    - id: initial-panel
      states:
        panel: {type: element, selector: "#section-panel", properties: [visible]}
      expect:
        panel: {visible: true}
    - id: cancel-drawing
      actions:
        - {type: click, selector: "[data-section-start]"}
        - {type: click, selector: "[data-section-cancel]"}
      states:
        status: {type: element, selector: "[data-section-status]", properties: [text]}
      expect:
        status: {text: "그리기를 취소했습니다. 완료한 영역은 유지합니다."}
    - id: reset
      actions:
        - {type: click, selector: "[data-section-reset]"}
      states:
        empty: {type: element, selector: "[data-section-empty]", properties: [visible]}
      expect:
        empty: {visible: true}
sources:
  - {id: main, path: ./analysisSection.main.js, language: javascript, editable: true}
  - {id: ui, path: ./analysisSection.ui.js, language: javascript, editable: true}
  - {id: api, path: ./analysisSection.api.js, language: javascript, editable: false}
  - {id: html, path: ./analysisSection.html, language: html, editable: true}
  - {id: css, path: ./analysisSection.css, language: css, editable: true}
featured: true
migrationSource: analysisSection.html
---

# 단면 분석

지도에 횡단면·종단면·원통·원반경 영역을 만들고 포함된 건물과 지하시설물을 확인합니다. 완료한 영역은 목록에서 펼쳐 모델 식별자를 확인하거나 개별 삭제할 수 있습니다.

우측의 ‘단면 분석’, ‘데이터’, ‘투명도’ 버튼으로 각 패널을 엽니다. 단면 분석 패널에서는 영역 그리기와 결과를, 데이터 패널에서는 대상 레이어와 지하 보기를, 투명도 패널에서는 영상·모델의 불투명도를 조절합니다.

## 다루는 기능

- `UAnalySection.setType()`과 `active()`로 네 가지 단면 입력을 시작합니다.
- `getFilteredList()`와 `getFilteredObject()`로 영역별 분석 유형·높이·포함 모델을 확인합니다.
- `removeFilter()`로 특정 영역을 지우고, 예제 소유의 분석만 초기화합니다.
- `U3dModelWFSLayer`와 U3F 건물의 표시를 바꾸고 영상·모델의 전역 투명도를 조절합니다.

## 사전 조건

GeOnDT 라이선스, WebGL 지원 브라우저와 외부 데이터 서버 연결이 필요합니다. 시작 위치는 부산이며 U3F 건물을 먼저 준비합니다. 건물이 보이지 않으면 2.5D 건물을 선택하고 확대 수준과 서버 연결 상태를 확인하세요. 지하시설물은 부산 WFS 데이터가 제공되는 범위에서 확인할 수 있습니다.

배경지도와 지형은 공통 런타임이 관리합니다. 지하 보기와 영상 투명도를 함께 조절하면 지하 데이터를 관찰하기 쉽습니다. 지형·배경지도 표시 변경은 우측 공통 패널을 사용하세요.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 횡단면을 선택하고 ‘영역 그리기’를 누릅니다. | 세 지점 이상을 클릭한 뒤 더블클릭하면 엔진의 높이 입력창이 열립니다. 입력한 높이의 영역과 모델 목록을 만듭니다. |
| 종단면을 선택하고 ‘영역 그리기’를 누릅니다. | 시작·끝 지점을 찍고 격자 위에 단면 윤곽을 그린 뒤 더블클릭하면 영역을 완성합니다. |
| 원통을 선택하고 ‘영역 그리기’를 누릅니다. | 시작점을 클릭한 뒤 반경·높이를 마우스로 정하고 다시 클릭하면 원통 영역을 만듭니다. |
| 원반경을 선택하고 ‘영역 그리기’를 누릅니다. | 중심과 반경을 두 번의 클릭으로 정하면 원형 영역을 만듭니다. |
| 분석 유형을 바꾸거나 ‘그리기 취소’를 누릅니다. | 진행 중인 입력만 취소하고 완료한 영역은 유지합니다. |
| 우측 ‘데이터’ 버튼을 누르고 레이어를 선택합니다. | 별도 데이터 패널에서 준비 상태를 표시하고 해당 건물·지하시설물을 불러옵니다. |
| 우측 ‘투명도’ 버튼을 누르고 영상·모델 투명도를 켠 뒤 슬라이더를 움직입니다. | 별도 투명도 패널에서 0은 투명, 1은 불투명으로 표시합니다. |
| 결과 항목을 펼칩니다. | 분석 유형, 모델 수와 소속 레이어를 확인합니다. 횡단면은 입력 높이도 표시합니다. URL 정보는 개발용 정보를 펼쳐 확인합니다. |
| 개별 ‘삭제’ 또는 ‘전체 지우기’를 누릅니다. | 해당 영역 또는 예제에서 만든 모든 영역·선택 표시를 제거합니다. |

개별 삭제는 그리기를 마치거나 취소한 뒤 사용할 수 있습니다. 진행 중인 입력의 측정 도형과 기존 영역 정리가 서로 간섭하지 않도록 그리는 동안에는 삭제 버튼을 잠급니다.

삭제 버튼은 결과 카드 오른쪽에 표시되며 항목을 접어도 사용할 수 있습니다.

결과는 **영역 생성 당시 로드된 모델**을 대상으로 합니다. 레이어를 나중에 켜거나 모델이 추가 로드되었으면 새 영역으로 다시 분석하세요. 결과가 0개여도 영역은 생성될 수 있으므로 지도에 대상 모델이 실제로 표시되는지 먼저 확인하세요.

영역별 결과는 객체 번호와 소속 레이어를 먼저 표시합니다. 객체의 ‘개발용 정보’에는 레이어 ID, 원본 모델의 URL 정보와 현재 메시 UUID를 표시합니다. U3F 복합 식별값에서 HTTP(S) 원본 URL만 추출하며, 복합 식별 문자열 전체는 표시하지 않습니다. 현재 식별값 형식에서 원본 URL을 확인할 수 없는 객체는 ‘URL 정보 없음’으로 안내합니다. 내부 식별값은 펼침 상태 유지에만 사용하며 변경하지 않습니다. 메시 UUID는 모델 재생성 시 변경될 수 있습니다. 영역 ID는 ‘영역 개발용 정보’에 표시하고, 상태 갱신 뒤에도 펼침 상태를 유지합니다.

## API Help

지도 위의 `도움말(Guide)` 스위치를 켜고 분석 유형이나 ‘영역 그리기’에 마우스를 올리면 선택한 모드의 기능, 입력 순서, 결과의 의미와 판정 제약을 확인할 수 있습니다. 횡단면·종단면·원통·원반경에 따라 설명과 `setType()` 코드가 함께 바뀝니다. 결과는 생성한 영역과 모델 목록이며, 모델 경계에 따른 근사 판정을 사용합니다. 횡단면의 입력 높이는 현재 단면 표시 높이와 최소 모델 높이 조건에 함께 사용됩니다.

그리기 Guide는 유형 설정, 입력 시작, 완료 판별과 결과 조회 흐름을 설명합니다. 유형에 따라 입력 도중에도 click 이벤트가 발생하므로 getFilteredList()의 영역 ID와 getFilteredObject()[id]의 결과가 모두 생성됐을 때 완료로 기록합니다. 포함 모델이 0개인 결과도 완료한 영역입니다.

영역마다 별도 분석 객체를 등록하므로, 그리기 취소는 현재 미완성 객체만 removeAnalysis()로 제거하고 다른 완료 영역·결과를 유지합니다. removeAnalysis() 자체는 지정한 분석의 결과까지 지우는 API이며, 완료 후 입력만 끝낼 때는 deactive()를 사용합니다. 완료 영역을 지우려면 결과의 ‘삭제’ 또는 ‘전체 지우기’를 사용합니다.

취소·결과·전체 지우기·데이터·지하 보기·영상 및 모델 투명도에도 관련 API와 실제 구현 소스를 연결했습니다. 투명도와 지하 보기는 현재 상태의 코드도 표시합니다. 도움말을 꺼도 조작은 그대로 동작하며 코드 편집기 미리보기에서도 같은 설명을 제공합니다.

## 관련 API

유형 변경은 `setType()` 후 `active()`로 반영합니다. 입력 중에도 `click` 이벤트가 발생할 수 있으므로 `getFilteredList()`의 영역 ID와 `getFilteredObject()[id]`의 결과를 함께 확인해 완료 처리합니다. 완료 콜백을 등록한 뒤 `active()`로 입력을 시작합니다. 영역마다 분석 객체를 별도로 등록해 취소·삭제가 다른 완료 영역을 초기화하지 않도록 합니다.

{{example-code:main:section.create}}

{{example-code:main:section.draw}}

기존 부산 U3F 주소와 전국 건물·부산 지하시설물 WFS 설정을 사용합니다. 레이어를 처음 켤 때 생성하고 준비가 끝난 뒤 마지막으로 요청한 표시 상태를 적용합니다. 종료 후 완료된 비동기 요청은 화면에 반영하지 않습니다.

{{example-code:main:section.layers}}

`removeFilter()`로 영역을 제거하고 `removeAnalysis()`로 예제 전용 분석 등록과 나머지 표시를 정리합니다. 공통 앱·배경지도·지형과 다른 기능의 분석은 유지하며, 종료 시 변경한 전역 투명도 설정을 복원합니다.

{{example-code:main:section.remove}}

횡단면 높이는 현재 엔진의 기본 입력창을 사용합니다. 입력창의 취소·숫자 검증과 높이 좌표 변환은 엔진의 현행 동작을 따릅니다.
