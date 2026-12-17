/** 표면 체적 분석의 기능과 실제 API 사용 흐름을 연결하는 도움말입니다. */
export const apiHelp = {
    "surface.mode": {
        "title": "분석 모드 · active() / deactive()",
        "description": "체적 분석 모드는 분석 객체를 활성화합니다. 기본 모드로 돌아가면 진행 중인 입력을 중단하고 앱을 지도 이동 모드로 바꿉니다. 모드를 바꾸는 것만으로 새 영역을 만들거나 기존 결과를 지우지 않습니다. 영역 그리기를 눌러 입력을 시작하세요.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.mode"
        }
    },
    "surface.target": {
        "title": "분석 대상 · UAnalySurfaceVolume.setTarget()",
        "description": "레이어 모드는 앱에 등록된 layerName을 사용합니다. 기본 3D Tiles와 WFS는 예제가 준비하고 서울 U3F는 공통 레이어를 사용합니다. Object3D 모드는 window.surfaceVolumeTarget에 미리 지정한 Mesh 또는 Group이 필요합니다. 대상 입력은 새 영역을 그리거나 실행할 때 적용되며 기존 영역의 대상은 바꾸지 않습니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.apply-settings"
        }
    },
    "surface.model-layers": {
        "title": "대상 모델 표시 · Layer.show()",
        "description": "모델 패널에서 켠 레이어를 분석 대상으로 선택합니다. 3D Tiles와 WFS는 처음 사용할 때 준비하며 서울 U3F는 공통 레이어를 사용합니다. 표시를 바꾸거나 모델이 추가 로드되어도 완료된 분석은 자동 재계산되지 않습니다. 대상이 로드된 뒤 재분석하세요.",
        "mode": "source",
        "source": {
            "sourceId": "main",
            "token": "surface.model-layers"
        }
    },
    "surface.model-view": {
        "title": "대상 위치로 이동 · fitLayerExtent()",
        "description": "예제의 3D Tiles를 준비하고 표시한 뒤 대상 범위로 카메라를 이동합니다. 이동 후 가시 범위를 갱신해 타일 로드를 요청합니다. 위치 이동은 체적 계산을 실행하지 않습니다.",
        "mode": "source",
        "source": {
            "sourceId": "main",
            "token": "surface.model-view"
        }
    },
    "surface.ref-constant": {
        "title": "고정 고도 기준면 · setReferenceSurface()",
        "description": "입력한 지도 고도(m)를 수평 기준면으로 사용해 대상 표면과의 높이 차를 계산합니다. 대상이 기준면보다 높으면 절토, 낮으면 성토로 집계합니다. 건물 자체 높이 입력과 구분하세요. 선택값은 setReferenceSurface()로 적용하고 새 영역의 설정에 저장합니다. 기존 영역은 생성 당시 기준면을 유지합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.apply-settings"
        }
    },
    "surface.ref-lowest": {
        "title": "영역 최저 평면 · setReferenceSurface()",
        "description": "영역 안에서 격자의 중심·꼭짓점으로 샘플링한 대상 표면의 최저 높이를 수평 기준면으로 사용합니다. 지형 전체의 최저 고도를 찾는 모드가 아니며 대상과 격자 간격에 따라 달라집니다. 유효한 표면 샘플과 경고를 확인하세요. 선택값은 setReferenceSurface()로 적용하고 새 영역의 설정에 저장합니다. 기존 영역은 생성 당시 기준면을 유지합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.apply-settings"
        }
    },
    "surface.ref-terrain": {
        "title": "지형 기준면 · setReferenceSurface()",
        "description": "앱에 등록된 지형 레이어의 표면을 기준으로 같은 위치의 대상 표면과 비교합니다. 기준 이름에는 실제 지형 layerName을 입력하며 해당 범위의 지형 데이터가 로드되어야 합니다. 누락 격자가 많으면 대상·지형 로드 상태를 확인하세요. 선택값은 setReferenceSurface()로 적용하고 새 영역의 설정에 저장합니다. 기존 영역은 생성 당시 기준면을 유지합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.apply-settings"
        }
    },
    "surface.ref-model": {
        "title": "기준 모델 · setReferenceSurface()",
        "description": "앱에 등록된 다른 모델 레이어의 표면과 분석 대상의 높이를 비교합니다. 기준 이름에는 실제 기준 모델 layerName을 입력하고 양쪽 모델의 범위와 로드 상태를 확인하세요. 선택값은 setReferenceSurface()로 적용하고 새 영역의 설정에 저장합니다. 기존 영역은 생성 당시 기준면을 유지합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.apply-settings"
        }
    },
    "surface.grid": {
        "title": "격자 크기·최대 개수 · setAnalysisOption()",
        "description": "격자 크기는 미터 단위의 양수이며 작을수록 샘플과 계산량이 늘어납니다. 최대 격자 수를 넘으면 계산이 중단되므로 영역을 줄이거나 간격을 키우세요. 설정 패널과 영역 입력창의 값은 새 영역에 적용됩니다. 기존 영역의 격자 입력은 재분석을 눌러야 editVolumeArea(id, {resolution})로 반영됩니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.options"
        }
    },
    "surface.tolerance": {
        "title": "절·성토 판정 허용값 · heightTolerance",
        "description": "현행 계산기는 격자 셀의 부호 있는 체적을 이 값과 비교해 절토·성토로 분류합니다. 0 이상의 값이며 높이(m)의 측정 오차를 지정하는 옵션이 아닙니다. 허용 범위 안의 작은 체적은 절토·성토 합계에서 제외됩니다. 새 계산 시 적용합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.options"
        }
    },
    "surface.sampling": {
        "title": "표면 샘플 검증 · surfaceSampling",
        "description": "각 격자 위치에서 기준면을 시작점으로 +Z·-Z 방향의 대상 표면을 검사하고 더 가까운 표면을 사용합니다. 항상 가장 높은 지붕을 선택하는 방식은 아닙니다. Face는 개별 교차면, Triangle은 최종 꼭짓점 면의 수평성을 검사하며 0~1 중 큰 값일수록 수평면에 엄격합니다. 비정상 Surface 제외 시 누락 격자와 커버리지를 함께 확인하세요.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.options"
        }
    },
    "surface.visual-options": {
        "title": "새 영역 가시화 설정 · visualization",
        "description": "새 영역에 저장할 외곽선·격자·높이 Heatmap·절토/성토 수직선·기준면 점의 표시와 스타일을 지정합니다. 투명도는 0~1이며 사용자 팔레트는 사용을 켰을 때 적용됩니다. 기존 영역은 생성 당시 스타일을 유지합니다. 완료 영역의 표시 전환은 결과 목록의 가시화 버튼을 사용하세요.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.options"
        }
    },
    "surface.draw": {
        "title": "영역 그리기 · UAnalySurfaceVolume.startDraw()",
        "description": "대상·기준면·계산 옵션을 검증하고 대상 레이어 준비를 기다린 뒤 입력을 시작합니다. 세 지점 이상 클릭하고 더블클릭하면 drawEnd에서 이름·격자 입력창을 표시합니다. 그리기 완료만으로 계산하지 않으며 분석 실행에서 addVolumeArea()와 runAnalysis()를 호출합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.draw"
        }
    },
    "surface.draw-stop": {
        "title": "그리기 종료 · UAnalySurfaceVolume.stopDraw()",
        "description": "현재 지도 입력 이벤트와 미리보기만 중단합니다. 입력한 다각형을 확정하거나 체적 계산을 시작하지 않습니다. 이미 열린 영역 입력창은 그대로이며 해당 창의 취소는 cancelDraw()로 임시 입력까지 정리합니다. 완료된 다른 영역은 유지합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.draw-stop"
        }
    },
    "surface.draw-cancel": {
        "title": "영역 입력 취소 · UAnalySurfaceVolume.cancelDraw()",
        "description": "이름·격자 입력창을 닫고 아직 등록하지 않은 입력점과 임시 도형을 정리합니다. addVolumeArea()와 runAnalysis()는 호출하지 않으므로 새 분석 영역이나 계산 결과를 만들지 않습니다. 기존 완료 영역은 유지합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.draw-cancel"
        }
    },
    "surface.compute": {
        "title": "분석 실행 · addVolumeArea() → runAnalysis()",
        "description": "영역 좌표·이름·현재 대상·기준면·격자·가시화 설정으로 addVolumeArea()에 분석 영역을 등록하고 반환한 ID로 runAnalysis()를 기다립니다. computeStart·progress·complete·cancel·error 이벤트로 상태를 갱신합니다. 완료된 결과로 목록과 수치를 표시하고 영역에 저장한 옵션으로 가시화를 생성합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.compute"
        }
    },
    "surface.compute-cancel": {
        "title": "계산 취소 · UAnalySurfaceVolume.cancelCompute()",
        "description": "computeStart에서 기록한 현재 영역 ID의 계산을 중단합니다. 계산 중일 때만 버튼을 사용할 수 있습니다. 영역 자체를 삭제하는 동작은 아니며 취소된 영역은 목록에서 재분석하거나 삭제할 수 있습니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.compute-cancel"
        }
    },
    "surface.reset": {
        "title": "전체 초기화 · UAnalySurfaceVolume.clear()",
        "description": "이 예제의 모든 분석 영역·진행 중인 입력·가시화를 정리하고 결과 표시를 비웁니다. 개별 영역만 지우려면 목록의 삭제를 사용하세요. 지도·지형·모델 레이어와 로컬 저장소에 저장한 설정은 유지합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.reset"
        }
    },
    "surface.recompute": {
        "title": "격자 수정·재분석 · editVolumeArea()",
        "description": "선택한 영역의 격자 크기를 양수로 검증하고 editVolumeArea(id, {resolution})의 완료를 기다린 뒤 결과와 가시화를 갱신합니다. 같은 영역 ID와 좌표를 사용하며 기존 대상·기준면·표면 검증·스타일 설정을 유지합니다. 설정 패널 값을 바꿔도 기존 영역에 일괄 적용되지 않습니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.recompute"
        }
    },
    "surface.results": {
        "title": "체적 결과 · UAnalySurfaceVolume.getResult()",
        "description": "선택한 영역의 완료 결과를 읽어 표시하며 새 계산을 실행하지 않습니다. 수평·표면·유효 면적은 m², 체적은 m³입니다. 기준면보다 높은 부분은 절토, 낮은 부분은 성토입니다. 높이 차와 유효·누락 격자, 커버리지·경고를 함께 확인하세요. 로드된 표면과 격자에 따른 추정값이므로 0 또는 낮은 커버리지를 실제 체적 없음으로 단정하지 마세요.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.results"
        }
    },
    "surface.remove": {
        "title": "영역 삭제 · removeVolumeAreaById()",
        "description": "선택한 ID의 분석 영역과 해당 가시화를 제거하고 결과 표시를 비웁니다. 다른 영역과 모델 레이어는 유지합니다. 화면에 보이는 가시화만 지우려면 가시화 탭의 전체 제거를 사용하세요.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.remove"
        }
    },
    "surface.visual-toggle": {
        "title": "종류별 가시화 · getVisualization() / show() / hide()",
        "description": "해당 영역과 고정 가시화 ID로 핸들을 조회합니다. 없으면 종류에 맞는 addBoundary·addGrid·addHeatmap·addVerticalLines·addReference로 생성하고, 있으면 show()·hide()로 표시를 전환합니다. 영역에 저장한 스타일을 사용하며 체적을 다시 계산하지 않습니다. 켜짐/꺼짐은 실제 핸들의 표시 상태입니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.visual-toggle"
        }
    },
    "surface.visual-hide": {
        "title": "가시화 전체 숨김 · hideAreaVisualizations()",
        "description": "선택한 영역에 이미 등록된 가시화를 모두 숨깁니다. 핸들과 계산 결과를 유지하므로 전체 표시 또는 종류별 버튼으로 다시 표시할 수 있습니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.visual-hide"
        }
    },
    "surface.visual-show": {
        "title": "가시화 전체 표시 · showAreaVisualizations()",
        "description": "선택한 영역에 이미 등록된 가시화 핸들만 모두 표시합니다. 전체 제거로 없앤 핸들은 생성하지 않습니다. 제거한 가시화는 종류별 버튼을 눌러 다시 만드세요.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.visual-show"
        }
    },
    "surface.visual-remove": {
        "title": "가시화 전체 제거 · removeAllVisualizations()",
        "description": "선택한 영역의 가시화 핸들과 표시 자원을 제거합니다. 분석 영역·설정·계산 결과는 유지하며 종류별 버튼으로 다시 생성할 수 있습니다. 전체 표시는 남아 있는 핸들만 표시합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.visual-remove"
        }
    },
    "surface.save": {
        "title": "분석 설정 저장 · UAnalySurfaceVolume.getParam()",
        "description": "현재 분석 영역의 좌표와 대상·기준면·계산·가시화 설정을 JSON으로 만들어 이 브라우저의 로컬 저장소에 보관합니다. 원본 모델 데이터와 실행 중 계산은 저장하지 않습니다. Object3D 자체도 직렬화하지 않으므로 불러오기 전에 현재 객체를 다시 준비해야 합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.save"
        }
    },
    "surface.load": {
        "title": "분석 설정 복원 · UAnalySurfaceVolume.loadParam()",
        "description": "저장 형식과 대상을 검증하고 레이어를 준비한 뒤 replace:true, compute:false로 불러옵니다. 현재 분석 영역을 저장된 영역으로 교체하며 자동 계산하지 않습니다. 각 영역의 재분석으로 결과를 생성하세요. Object3D 대상은 window.surfaceVolumeTarget의 현재 객체를 다시 연결합니다.",
        "mode": "source",
        "source": {
            "sourceId": "ui",
            "token": "surface.load"
        }
    }
};
