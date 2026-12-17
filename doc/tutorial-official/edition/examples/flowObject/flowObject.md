---
title: PCB 배선 흐름
theme: pastel-glass-map
output: flowObject.html
editor: true
category: analysis
summary: PCB 기판에 패드와 전선을 배치하고 전원에서 두 LED로 흐름이 분기하는 모습을 재생합니다.
tags: [PCB, 흐름 객체, 전선, 패드, 그래프]
apis: [U3dFlowPipe, U3dAdaptedGeometry, U3dBox, U3dNodeManager, U3dVectorLayer, U3dSelect]
runtime:
  commonUi: {imageLayerPanel: false, terrainLayerPanel: false}
  home: {longitude: 126.9395, latitude: 37.52, height: 630, duration: 0, pitch: 18}
  baseLayers: []
  terrain: {enabled: false}
  mapTools: [home, north, zoom-in, zoom-out]
  cameraStatus: false
  help: true
  loading: true
verification:
  legacyUrl: /tutorial-official/examples/flowObject/flowObject.baseline.html
  scenarios:
    - id: initial-flow-settings
      states:
        canvas: {type: element, selector: "#map canvas", properties: [exists, visible]}
        flowType:
          type: element
          selector: {legacy: "#flow-type", edition: "#flowObject-type"}
          properties: [value]
        status:
          type: element
          selector: {legacy: "#anim-status", edition: "[data-flow-status]"}
          properties: [text]
      compare: [flowType, status]
      expect:
        canvas: {exists: true, visible: true}
        flowType: {value: COLOR_BAND}
        status: {text: 정지}
    - id: switch-to-pipe-mode
      actions:
        - type: click
          targets: [legacy]
          selector: "#analy-bnt"
        - type: click
          selector: {legacy: ".seg-btn[data-mode='pipe']", edition: "[data-flow-mode='pipe']"}
      states:
        pipeMode:
          type: element
          selector: {legacy: ".seg-btn.is-active[data-mode='pipe']", edition: "[data-flow-mode='pipe'].is-active"}
          properties: [exists]
      compare: [pipeMode]
      expect:
        pipeMode: {exists: true}
sources:
  - {id: main, path: ./flowObject.main.js, language: javascript, editable: true}
  - {id: ui, path: ./flowObject.ui.js, language: javascript, editable: true}
  - {id: setup, path: ./flowObject.setup.js, language: javascript, editable: true}
  - {id: html, path: ./flowObject.html, language: html, editable: true}
  - {id: css, path: ./flowObject.css, language: css, editable: true}
imports: []
migrationSource: flowObject.html
migrationFingerprint: b299483218435cc51d6b277ef457d5c938849b3e014cac5f8401ee0568fe3cc1
dependencies: []
---

# PCB 배선 흐름

기판의 빈 지점이나 금색 패드를 차례로 클릭해 평면에 경로를 그리고, 더블클릭으로 전선 하나를 완성하는 예제입니다.
흐름은 `COLOR_BAND`, `COLOR_FILL`, `ARROW`로 표시합니다. 연결된 패드에 흐름이 도달하면 그곳에서 출발하는 다른 전선이 이어서 재생됩니다.

## 다루는 기능

- 금색 패드는 전선이 연결되는 지점입니다. 패드를 클릭하면 시작점, 경유점 또는 끝점을 그 중심에 맞춥니다.
- `U3dFlowPipe`로 기판 위의 경로를 그리고 표현 방식·색·불투명도·반지름·흐름 속도를 지정합니다.
- 전선을 선택하면 왼쪽 팝업의 `설정` 탭에서 현재 값을 수정하고, `연결 정보` 탭에서 연결된 패드와 전선 속성을 확인할 수 있습니다.
- 패드를 선택하면 왼쪽 팝업에 그 패드의 `연결 정보`가 열립니다.
- 패드에서 흐름이 분기하거나 합류합니다. 모든 분기의 재생이 끝나면 같은 시작점에서 다시 재생합니다.
- 도형을 삭제할 때 그래프 연결을 함께 해제하고, 예제가 끝날 때 지도 이벤트·선택기·예제 소유 레이어를 정리합니다.

## 사전 조건

- GeOnDT 엔진과 로컬 개발 서버의 라이선스가 준비되어 있어야 합니다.
- 기판과 칩, LED 모형은 예제에서 생성합니다. 기판은 처음부터 위쪽에서 내려다보는 구도로 표시됩니다.
- 처음에는 두 LED로 분기하는 샘플과 함께 `객체 선택` 모드로 시작합니다.

## 조작 및 예상 결과

| 조작 | 예상 결과 |
| --- | --- |
| 처음 화면에서 선택 없이 `시작`을 누릅니다. | 전원에서 출발한 흐름이 분기 패드에 닿으면 두 LED 쪽 전선이 이어서 재생됩니다. 각 LED의 점등 상태는 해당 입력부를 지나는 흐름에 따라 바뀝니다. |
| 전선 하나에 여러 LED 옆의 금색 입력부를 끝점이나 경유점으로 연결하고 `시작`을 누릅니다. | 각 LED는 흐름이 자기 입력부에 도달하면 켜지고, 흐름의 뒤쪽 끝이 지나가거나 전선의 재생이 끝나면 꺼집니다. |
| 여러 전선을 같은 LED 입력부에 연결하고 `시작`을 누릅니다. | 입력부에 흐름이 하나라도 있으면 LED가 켜집니다. 마지막 흐름까지 지나가면 꺼집니다. |
| `패드 추가` 모드에서 기판 위를 클릭합니다. | 전선을 연결할 수 있는 금색 패드가 배치됩니다. |
| `전선 추가`를 고르고 기판의 빈 지점 또는 패드를 클릭한 뒤 포인터를 움직입니다. | 기판 평면에서 마지막 경로점부터 포인터까지 배선의 미리보기를 표시합니다. |
| 빈 지점과 경유 패드를 차례로 클릭합니다. | 클릭할 때마다 평면에 경로점을 추가합니다. 클릭한 패드는 중심에 맞춰 전선에 연결합니다. |
| 빈 지점이나 패드에서 더블클릭합니다. | 해당 지점을 마지막 경로점으로 한 번만 포함해, 두 점 이상의 경로를 전선 하나로 확정합니다. |
| 경유 패드에서 시작하는 새 전선을 그리고 첫 번째 전선의 흐름을 재생합니다. | 첫 번째 전선의 흐름이 경유 패드에 도달하면 그곳에서 출발하는 전선도 재생됩니다. |
| Esc·Enter 또는 편집 모드 전환을 사용합니다. | 미완성 경로를 취소합니다. 입력란·버튼에서 Enter를 누르면 해당 입력·버튼의 기본 동작을 사용합니다. |
| `객체 선택`에서 기판의 패드를 클릭합니다. | 왼쪽에 입력·경유·출력 전선과 패드의 노드 식별자, 등록된 속성이 표시됩니다. |
| 패드의 `연결 정보`에서 전선 이름을 누릅니다. | 카메라가 현재 각도로 전선 경로의 중간점에 부드럽게 이동합니다. 패드 버튼과 같은 배율로 주변 배선을 볼 수 있습니다. 패드 선택과 `연결 정보`는 유지됩니다. |
| `객체 선택`에서 전선을 클릭하고 왼쪽 팝업의 `연결 정보` 탭을 엽니다. | 시작·경유·끝 패드와 전선의 연결 식별자 및 계산 속성이 표시됩니다. 패드 이름을 누르면 카메라가 현재 각도로 부드럽게 이동해 패드와 주변 배선을 가까이 보여줍니다. 전선 선택과 `연결 정보` 탭은 유지됩니다. |
| 왼쪽 팝업의 `설정` 탭에서 표현 방식·색·속도·반지름 등을 바꾸고 적용합니다. | 선택한 전선에 설정을 적용합니다. 재생 중에는 지정한 흐름 색을 사용합니다. 팝업을 닫은 뒤 기판에서 전선을 다시 클릭하면 설정이 열립니다. |
| 오른쪽의 `저장하기`를 누릅니다. | 기판 위의 패드와 완성된 전선의 경로·연결 관계·스타일·흐름 속도를 `flowObject.json`으로 내려받습니다. 그리다 만 전선은 저장에서 제외됩니다. |
| 오른쪽의 `불러오기`를 누르고 저장한 JSON 파일을 선택합니다. | 파일의 형식과 연결 정보를 검증한 뒤 현재 패드와 전선을 저장된 배치로 바꿉니다. 복원한 배선은 정지 상태에서 시작합니다. |
| 오른쪽 PCB 배선 팝업을 열거나 닫습니다. | 화면 하단의 애니메이션 바도 함께 표시하거나 숨깁니다. |
| 선택 없이 하단 바의 `시작`을 누릅니다. | 흐름이 들어오는 연결이 없는 경로와 독립 전선부터 재생합니다. 흐름이 연결 패드에 도달하면 다음 전선을 시작합니다. |
| 파이프나 패드를 선택하고 `시작`을 누릅니다. | 선택한 전선 또는 선택한 패드에서 출발하는 전선부터 재생합니다. |
| 모든 분기의 재생이 끝날 때까지 기다립니다. | `시작`을 눌렀을 때와 같은 시작점에서 다음 회차를 재생합니다. LED는 새로 도착하는 흐름에 따라 다시 켜집니다. |
| `일시정지`·`재개`를 누릅니다. | 현재 회차의 흐름 위치를 유지한 채 멈추거나 이어서 재생합니다. |
| `초기화`를 누릅니다. | 반복 재생을 멈추고 전선 위의 흐름 표시를 지우며 LED를 끕니다. |
| 초기화한 뒤 `시작`을 누릅니다. | 새로 `시작`을 눌렀을 때의 선택을 기준으로 다시 반복 재생합니다. |
| 객체를 선택한 뒤 상단의 `선택 지우기`를 누릅니다. | 선택한 전선 또는 패드를 제거합니다. 패드를 제거하면 연결된 전선도 함께 제거합니다. |
| `전체 지우기`를 누릅니다. | 기판 위의 패드, 전선, 미완성 경로를 정리합니다. |
| 기판의 패드와 전선을 지운 뒤 `분기 샘플 불러오기`를 누릅니다. | 전원에서 분기 패드를 거쳐 두 LED로 연결되는 샘플 배선을 배치합니다. |

합류하는 패드에서 처음 도착한 흐름이 출력을 시작합니다. 외부에서 들어오는 흐름이 없는 순환 경로는 경로 안의 파이프 하나에서 자동으로 시작합니다. 분기나 순환을 거쳐 같은 파이프에 다시 도달해도 해당 파이프는 한 회차에 한 번만 재생됩니다.

`연결 정보`의 전선 속성에는 파이프 저항이 표시됩니다. 시작 패드에 유효한 전압·저항 값이 있으면 전압, 전원 저항과 전류도 표시됩니다. 전류는 시작 패드의 전압·저항과 전선 길이·반지름을 사용하는 단일 전선 계산 예시입니다.

## 관련 API

- `U3dAdaptedGeometry.setGeometry`: 금색 패드를 납작한 `THREE.BoxGeometry`로 표시합니다. 전선을 연결할 때는 패드에 저장한 기판 평면의 중심 좌표로 경로점을 맞춥니다.
- `U3dBox`: 기판과 전원·칩·LED 모형을 구성합니다.
- `U3dNodeManager.addNode`, `registerLink`, `unregisterLink`, `removeNode`: 패드와 완성된 전선의 연결을 등록하고 제거합니다. 빈 끝점에는 화면에 표시되지 않는 노드를 배정합니다.
- `U3dFlowPipe.addWorldPosition`, `previewPipe`, `endPreviewPipe`: 클릭한 지점을 경로에 추가하고 포인터 미리보기를 표시하거나 종료합니다.
- `U3dFlowPipe.flowStart`, `flowPause`, `flowResume`, `flowStop`: 흐름 애니메이션을 제어합니다.
- `U3dFlowPipe`의 `flowUpdate`, `flowEnd`: 흐름 위치로 후속 전선의 시작과 LED 점등을 제어하고, 종료된 전선은 LED 점등 판단에서 제외합니다.
- `U3dVectorLayer`, `U3dSelect`: 도형 등록·제거와 선택을 담당합니다.

### 패드와 노드 등록

{{example-code:flowObject.adapter}}

### 파이프 경로 추가

{{example-code:flowObject.pipe}}
