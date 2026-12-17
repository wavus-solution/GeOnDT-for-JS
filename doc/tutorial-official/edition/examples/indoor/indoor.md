---
title: "실내(indoor) 모델 레이어"
theme: pastel-glass-map
output: indoor.html
editor: true
category: model
summary: "화면에 실내(indoor)모델을 출력하는 예제입니다. 1인칭 모드와 3인칭 모드를 지원하며, 1인칭 모드를 선택 시 보행 모드가 활성화됩니다. 내부 인테리어가 된 인도어(indoor) 모델 예제 1. [1인칭..."
tags: []
apis:
  - "createloadingBar"
  - "createTdsModelLayer"
  - "endloadingBar"
  - "fitLayerExtent"
  - "getCameraState"
  - "getMode"
  - "setGeoCenterToOverviewMap"
  - "setIntensityLight"
  - "setPanMode"
  - "setRotationOverviewMap"
  - "setWalkMode"
  - "showLayer"
  - "U3dAPP"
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
  - {id: main, path: ./indoor.main.js, language: javascript, editable: true}
  - {id: ui, path: ./indoor.ui.js, language: javascript, editable: true}
  - {id: html, path: ./indoor.html, language: html, editable: true}
  - {id: css, path: ./indoor.css, language: css, editable: true}
imports: []
featured: false
migrationSource: indoor.html
migrationFingerprint: ff8ffbe4898da8d59a43aa3c4b0470c48e4e188a00027019662c92357ae02dc7
dependencies: []
---

# 실내(indoor) 모델 레이어

화면에 **실내(indoor)모델을 출력**하는 예제입니다.  
1인칭 모드와 3인칭 모드를 지원하며, 1인칭 모드를 선택 시 보행 모드가 활성화됩니다.

 

```
내부 인테리어가 된 인도어(indoor) 모델 예제
        1. [1인칭 모드]의 버튼을 클릭하면 해당 위치로 이동하며, 보행모드가 활성화 됩니다.
        2. 보행모드에서는 '방향키' 또는 'WASD' 버튼으로 이동할 수 있습니다.
        3. [3인칭 모드] 버튼을 클릭하면, 3인칭 조작이 가능한 모드로 전환됩니다.
```
