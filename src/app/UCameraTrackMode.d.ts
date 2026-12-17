// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dApp, U3dAppCameraTrack, U3dAppCameraTrackEvent, U3dAppCameraTrackEventOptions, U3dAppCameraTrackLookAtKeyframe } from "./U3dApp.js";
import type { UScene } from "../core/UScene.js";
import type { UInstancedMesh, UInstancedMeshCO } from "../core/mesh/UInstancedMesh.js";
import type { TransformControls } from "../lib/three/controls/TransformControls.js";
import type { UMapControls } from "../mode/UMapControls.js";

/**
     * 카메라 트랙 모드가 지원하는 원근·직교 카메라입니다.
     */
    type UCameraTrackModeCamera = (three.PerspectiveCamera & Partial<{
        isOrthographicCamera: undefined;
    }>) | (three.OrthographicCamera & Partial<{
        isPerspectiveCamera: undefined;
    }>);

/**
     * 카메라 트랙 모드 시작 전에 준비되었는지 확인하는 앱 자원입니다.
     */
    type UCameraTrackModeReadyResources = {
        /**
         * 장면의 메인 카메라 조회
         */
        getCamera: () => UCameraTrackModeCamera;
        /**
         * 렌더 캔버스 조회
         */
        getCanvas: () => HTMLCanvasElement;
        /**
         * 앱 컨테이너 조회
         */
        getContainer: () => HTMLElement;
        /**
         * 주석 전용 장면 조회
         */
        getSceneComment: () => UScene;
        /**
         * 지도 카메라 컨트롤 조회
         */
        getMapControl: () => UMapControls;
    };

/**
     * 카메라 트랙 모드의 시작 조건을 충족한 앱입니다.
     */
    type UCameraTrackModeApp = UCameraTrackModeReadyResources & U3dApp;

/**
     * 카메라 트랙 모드와 편집 화면 구현 사이의 계약입니다.
     */
    type UCameraTrackModeViewHandle = {
        /**
         * 편집 포인터와 단축키를 받는 영역
         */
        _surface: HTMLElement;
        /**
         * 편집 영역으로 포커스 이동
         */
        _focusSceneInput: () => void;
        /**
         * 편집 대상 캔버스의 터치 설정 적용 또는 지정 해제
         */
        _setEditCanvas: (arg0: (HTMLCanvasElement | null)) => void;
        /**
         * 편집·재생 상태 표시
         */
        _update: (state: UCameraTrackModeViewState) => void;
        /**
         * 탐색 위치·진행률 백분율·재생 시간·남은 정차 표시 갱신
         */
        _updatePlaybackProgress: (progress: number, elapsed: number, duration: number, stopRemaining: number) => void;
        /**
         * 캔버스 녹화 시작 및 성공 여부 확인
         */
        _startRecording: (canvas: HTMLCanvasElement) => boolean;
        /**
         * 현재 녹화 중인지 확인
         */
        _isRecording: () => boolean;
        /**
         * 현재 캔버스의 영상 프레임 요청
         */
        _requestRecordingFrame: () => void;
        /**
         * 녹화 중지 및 다운로드 또는 저장 요청이 없는 녹화 취소
         */
        _stopRecording: (save?: boolean) => void;
        /**
         * 입력 연결과 화면 해제
         */
        _dispose: () => void;
    };

/**
     * 미리보기 종료 후 되돌릴 장면의 카메라 자세입니다.
     */
    type UCameraTrackModePreview = {
        /**
         * 미리보기 시작 시 화면에 사용 중이던 카메라
         */
        camera: UCameraTrackModeCamera;
        /**
         * 시작 전 카메라 위치
         */
        position: three.Vector3;
        /**
         * 시작 전 카메라 회전
         */
        quaternion: three.Quaternion;
        /**
         * 시작 전 카메라 위쪽 방향
         */
        up: three.Vector3;
        /**
         * 시작 전 지도 컨트롤이 바라보던 지점
         */
        target: three.Vector3;
    };

/**
     * 중간 포인트 삽입 클릭을 판별할 때 보관하는 입력입니다.
     */
    type UCameraTrackModeInsertionGesture = {
        pointerId: number;
        x: number;
        y: number;
    } & Partial<{
        point: undefined;
        original: undefined;
        gizmo: undefined;
    }>;

/**
     * 점이나 시선 지점의 이동과 취소를 처리할 때 보관하는 입력입니다.
     */
    type UCameraTrackModeEditGesture = {
        pointerId: number;
        point: three.Vector3;
        original: three.Vector3;
        gizmo: boolean;
    } & Partial<{
        x: undefined;
        y: undefined;
    }>;

/**
     * 편집 영역에서 캡처한 제스처입니다.
     */
    type UCameraTrackModeGesture = UCameraTrackModeInsertionGesture | UCameraTrackModeEditGesture;

/**
     * 입력 활성 상태와 재생 충돌을 제어하는 데 사용하는 기존 카메라 컨트롤 멤버입니다.
     */
    type UCameraTrackModeControl = {
        /**
         * 입력 활성 여부
         */
        enabled: boolean;
        /**
         * 독립 갱신 타이머가 있으면 그 식별자
         */
        _updateId?: number | null;
        /**
         * 독립 갱신 중지
         */
        deactive?: () => void;
        /**
         * 독립 갱신 재개
         */
        active?: () => void;
        /**
         * 카메라 비행과 관성 중지
         */
        stopFly?: () => void;
    };

/**
     * 입력 연결과 모드 해제 시 연결 제거를 함께 등록합니다.
     */
    type UCameraTrackModeListener = <K extends keyof DocumentEventMap>(target: EventTarget, type: K, callback: (event: DocumentEventMap[K]) => void, ...options: Partial<[AddEventListenerOptions]>) => void;

/**
     * 트랙 편집 점을 표시하는 구체 인스턴스 메시입니다.
     */
    type UCameraTrackModePointMesh = UInstancedMesh<three.SphereGeometry, three.MeshBasicMaterial, number, UInstancedMeshCO>;

/**
     * 위치 변경 시 objectChange 이벤트를 발생시키는 편집 기즈모입니다.
     */
    type UCameraTrackModeGizmo = TransformControls & {
        camera: UCameraTrackModeCamera;
        enabled: boolean;
    } & three.EventDispatcher<{
        objectChange: Record<string, never>;
    }>;

/**
     * 카메라 트랙 모드 편집 화면의 입력 전달 계약입니다.
     */
    type UCameraTrackModeViewCallbacks = {
        /**
         * 도구·트랙 점 편집·재생·종료 명령 처리
         */
        onAction: (action: string) => void;
        /**
         * 0 이상 1 이하의 트랙 위치 변경
         */
        onSeek: (progress: number) => void;
        /**
         * 선택한 트랙 점의 100m 상공에서 내려다보는 편집 지도 시점으로 이동
         */
        onFocusTrackPoint: () => void;
        /**
         * 재생·그리기·포인트 표시 크기·시선 전환 길이 변경
         */
        onOption: (arg0: string, arg1: (number | boolean | string)) => void;
        /**
         * 카메라의 위치 또는 로컬 회전(도) 오프셋 변경
         */
        onOffsetChange: (kind: "position" | "rotation", axis: "x" | "y" | "z", value: number) => void;
        /**
         * 카메라 위치 오프셋의 좌표 기준 변경
         */
        onPositionOffsetSpaceChange: (space: "local" | "world") => void;
        /**
         * 포인트 목록의 선택 변경
         */
        onSelectPoint: (index: number) => void;
        /**
         * 선택 포인트의 X·Y·Z 값 변경
         */
        onPointChange: (axis: string, value: number) => void;
        /**
         * 구간 인덱스의 이동 속도(m/s) 변경이며 유한한 양수 또는 기본 속도를 쓰는 null
         */
        onSegmentSpeed: (arg0: number, arg1: (number | null)) => void;
        /**
         * 포인트 인덱스의 정차 시간(초) 변경이며 0 이상 유한수, 0은 정차 해제
         */
        onPointStop: (index: number, seconds: number) => void;
        /**
         * JSON으로 저장할 트랙의 복사본 생성이며 직렬화할 수 없으면 예외 발생
         */
        onExport: () => U3dAppCameraTrack;
        /**
         * 파일에서 읽은 JSON의 검증과 트랙 교체이며 실패하면 예외 발생
         */
        onImport: (json: string) => void;
        /**
         * 원래 식별자 또는 신규 이벤트의 null과 새 정보를 검증·저장하고 결과 식별자 반환
         */
        onSaveEvent: (arg0: (string | null), arg1: U3dAppCameraTrackEventOptions) => string;
        /**
         * 지정 이벤트의 삭제 여부 반환
         */
        onDeleteEvent: (id: string) => boolean;
        /**
         * 기존 data를 엄격하게 검증한 JSON 문자열이며 undefined는 빈 문자열, 지원하지 않는 값은 예외 발생
         */
        onFormatEventData: (data: unknown) => string;
        /**
         * 트랙 지점이나 구간에서 바라볼 장면 지점을 선택하거나 진행 중인 선택을 취소
         */
        onPickLookAtKeyframe: (progress: number, endProgress?: number) => void;
        /**
         * 키프레임의 진행률로 이동하고 시선 지점을 XYZ 기즈모의 이동 대상으로 선택
         */
        onEditLookAtKeyframe: (progress: number) => void;
        /**
         * 지정한 진행률의 시선 키프레임을 삭제
         */
        onDeleteLookAtKeyframe: (progress: number) => void;
    };

/**
     * 트랙 교체 전에 계산을 마친 경로와 거리 표본입니다.
     */
    type UCameraTrackModePath = {
        /**
         * 트랙 점의 월드 좌표(EPSG:3857)
         */
        points: Array<three.Vector3>;
        /**
         * 표시 좌표의 기준 월드 좌표(EPSG:3857)
         */
        origin: three.Vector3;
        /**
         * 원점을 뺀 상대 좌표
         */
        local: Array<three.Vector3>;
        /**
         * 보간 경로이며 서로 다른 점이 부족하면 null
         */
        curve: three.CurvePath<three.Vector3> | three.CatmullRomCurve3 | null;
        /**
         * 보간에 사용한 점의 배열 순서에 맞춘 원본 트랙 포인트 인덱스
         */
        curvePointIndices: Array<number>;
        /**
         * 원본 트랙 포인트 순서별 0 이상 1 이하의 호 길이 진행률
         */
        pointProgresses: Array<number>;
        /**
         * 월드 좌표(EPSG:3857) 단위의 경로 길이
         */
        length: number;
        /**
         * 높이 변화를 포함한 경로의 실제 길이이며 미터 단위
         */
        distance: number;
        /**
         * 호 길이 진행률과 시작점부터의 누적 실제 거리(m)의 대응 표본
         */
        distanceSamples: Array<{
            progress: number;
            distance: number;
        }>;
    };

/**
     * JSON 검증과 경로 계산을 마친 트랙 교체 입력입니다.
     */
    type UCameraTrackModeTrackImport = {
        /**
         * 검증하고 복사한 트랙 저장 정보
         */
        track: U3dAppCameraTrack;
        /**
         * 미리 계산한 경로와 실제 거리
         */
        path: UCameraTrackModePath;
        /**
         * 구간 속도·정차와 수치 범위 검증을 마친 재생 시간 계획이며 별도 설정이나 이동 거리가 없으면 null
         */
        motionProfile: UCameraTrackModeMotionProfile | null;
    };

/**
     * 카메라 트랙 모드 편집 화면에 표시하는 현재 상태입니다.
     */
    type UCameraTrackModeViewState = {
        /**
         * 현재 편집 도구이며 navigate는 장면에서 Escape로 진입하는 탐색 상태
         */
        tool: "draw" | "edit" | "insert" | "navigate";
        /**
         * 트랙 포인트의 X·Y·Z 값
         */
        points: Array<three.Vector3Like>;
        /**
         * points의 각 원본 포인트에 대응하는 0 이상 1 이하의 트랙 호 길이 진행률. 편집 화면은 이 배열을 읽기 전용으로 사용
         */
        pointProgresses: Array<number>;
        /**
         * 선택 포인트 인덱스이며 선택이 없으면 -1
         */
        selectedIndex: number;
        /**
         * 시간 기준의 기본 이동 시간 또는 속도 기준의 계산 시간이며 초 단위
         */
        duration: number;
        /**
         * 기본 이동 시간 또는 이동 속도를 기준으로 사용하는지 여부
         */
        timingMode: "duration" | "speed";
        /**
         * 속도 기준의 기본 이동 속도 또는 시간 기준의 실제 평균 속도이며 m/s 단위
         */
        speed: number;
        /**
         * 구간 순서별 개별 이동 속도(m/s)이며 null은 기본 속도 사용
         */
        segmentSpeeds: Array<number | null>;
        /**
         * 포인트 순서별 0 이상 정차 시간(초)이며 0은 정차 없음
         */
        pointStops: Array<number>;
        /**
         * 개별 속도가 없는 구간의 기본 이동 속도(m/s)
         */
        defaultSpeed: number;
        /**
         * 구간 속도와 정차를 반영한 유효한 재생 계획이 있는지 여부
         */
        hasMotionProfile: boolean;
        /**
         * 구간 속도·정차를 반영한 실제 전체 재생 시간(초)
         */
        playbackDuration: number;
        /**
         * 현재 포인트에서 남은 정차 시간(초)이며 정차 중이 아니면 0
         */
        stopRemaining?: number;
        /**
         * 높이 변화를 포함한 트랙의 실제 길이이며 미터 단위
         */
        distance: number;
        /**
         * 현재 위치까지의 재생 시간이며 초 단위
         */
        elapsed: number;
        /**
         * 새 포인트의 장면 높이에 더할 월드 좌표(EPSG:3857) 단위의 값
         */
        height: number;
        /**
         * 트랙 포인트와 시선 지점 구체의 기본 크기에 대한 표시 비율(%)이며 10 이상 200 이하의 정수
         */
        pointSize: number;
        /**
         * 시선 전환에 사용하는 트랙 호 길이의 최대 비율(%)이며 5 이상 30 이하의 정수
         */
        lookAtBlendPercent: number;
        /**
         * 카메라 위치에 더할 X·Y·Z 값
         */
        positionOffset: three.Vector3Like;
        /**
         * 위치 오프셋의 카메라 로컬 또는 월드 좌표 기준
         */
        positionOffsetSpace: "local" | "world";
        /**
         * 시선에 더할 카메라 로컬 축의 X·Y·Z 회전 각도(도)
         */
        rotationOffset: three.Vector3Like;
        /**
         * 반복 재생 여부
         */
        loop: boolean;
        /**
         * 곡선 보간 여부
         */
        smooth: boolean;
        /**
         * 월드 좌표(EPSG:3857) 기준 0 이상 1 이하의 트랙 호 길이 진행률
         */
        progress: number;
        /**
         * 현재 등록한 이벤트 목록
         */
        events: Array<U3dAppCameraTrackEvent>;
        /**
         * 트랙 가져오기·비우기 시 기존 이벤트 편집 초안을 초기화할 증가 값
         */
        eventSelectionVersion: number;
        /**
         * 명시적 seek·트랙 비우기와 그 실행 취소에서 이벤트 위치를 갱신할 증가 값
         */
        eventPositionRevision: number;
        /**
         * 시선 지점이 XYZ 기즈모의 이동 대상으로 선택되었는지 여부
         */
        trackingPointSelected: boolean;
        /**
         * 진행률 오름차순의 시선 키프레임과 월드 목표 좌표
         */
        lookAtKeyframes: Array<U3dAppCameraTrackLookAtKeyframe>;
        /**
         * 장면에서 목표 좌표를 선택하는 키프레임의 진행률이며 진행 중인 선택이 없으면 null
         */
        lookAtKeyframePicking: number | null;
        /**
         * 장면에서 목표 좌표를 선택 중인 시선 구간의 종료 진행률
         */
        lookAtKeyframePickingEnd?: number;
        /**
         * XYZ 기즈모 편집용으로 선택한 키프레임의 진행률이며 선택하지 않았으면 null
         */
        selectedLookAtKeyframe: number | null;
        /**
         * 촬영 카메라 시점 사용 여부
         */
        previewing: boolean;
        /**
         * 재생 중 여부
         */
        playing: boolean;
        /**
         * 현재 또는 마지막 재생 방향이며 1은 정방향, -1은 역방향
         */
        playbackDirection: 1 | -1;
        /**
         * 중간 점을 삽입할 경로가 있는지 여부
         */
        canInsertPoint: boolean;
        /**
         * 되돌릴 트랙 포인트 편집 기록이 있는지 여부
         */
        canUndo: boolean;
        /**
         * 길이가 있는 트랙인지 여부
         */
        canPreview?: boolean;
        /**
         * 편집·재생 상태 안내
         */
        message?: string;
    };

/**
     * 이동·정차 시간표를 만들기 위해 중복 위치를 합친 제어점입니다.
     */
    type UCameraTrackModeMotionKnot = {
        /**
         * 제어점의 0 이상 1 이하 호 길이 진행률
         */
        progress: number;
        /**
         * 트랙 시작점부터의 누적 실제 거리(m)
         */
        distance: number;
        /**
         * 같은 위치에서 합산한 정차 시간(초)
         */
        stop: number;
        /**
         * 같은 위치에 있는 마지막 원본 제어점의 인덱스
         */
        index: number;
    };

/**
     * 구간별 재생 계획에서 하나의 가감속·등속·정차 구간입니다.
     */
    type UCameraTrackModeMotionPhase = {
        /**
         * 가감속·등속 이동 또는 포인트 정차 구분
         */
        kind: "ramp" | "cruise" | "stop";
        /**
         * 한 재생 회차 안의 시작 시간(초)
         */
        startTime: number;
        /**
         * 한 재생 회차 안의 종료 시간(초)
         */
        endTime: number;
        /**
         * 시작 위치의 누적 실제 거리(m)
         */
        fromDistance: number;
        /**
         * 종료 위치의 누적 실제 거리(m)
         */
        toDistance: number;
        /**
         * 시작 이동 속도(m/s)
         */
        v0: number;
        /**
         * 종료 이동 속도(m/s)
         */
        v1: number;
        /**
         * 시작 경계가 제어점과 일치하면 그 트랙 진행률이며 구간 내부 경계는 null로 거리 역변환 사용
         */
        fromProgress: number | null;
        /**
         * 종료 경계가 제어점과 일치하면 그 트랙 진행률이며 구간 내부 경계는 null로 거리 역변환 사용
         */
        toProgress: number | null;
    };

/**
     * 구간 속도와 포인트 정차를 반영한 한 회차의 재생 계획입니다.
     */
    type UCameraTrackModeMotionProfile = {
        /**
         * 실제 전체 재생 시간(초)
         */
        duration: number;
        /**
         * 트랙의 실제 전체 길이(m)
         */
        distance: number;
        /**
         * 시간순 이동·정차 구간
         */
        phases: Array<UCameraTrackModeMotionPhase>;
    };

/**
     * 재생 계획의 한 시각에서 계산한 위치와 정차 시간입니다.
     */
    type UCameraTrackModeMotionSample = {
        /**
         * 0 이상 1 이하의 트랙 진행률
         */
        progress: number;
        /**
         * 남은 정차 시간(초)이며 정차 중이 아니면 0
         */
        stopRemaining: number;
        /**
         * 현재 정차에서 지난 시간(초)이며 이동 중이면 0, 마지막 정차 완료 시에는 그 정차 전체 시간 유지
         */
        stopElapsed: number;
    };

export type { UCameraTrackModeApp, UCameraTrackModeCamera, UCameraTrackModeControl, UCameraTrackModeEditGesture, UCameraTrackModeGesture, UCameraTrackModeGizmo, UCameraTrackModeInsertionGesture, UCameraTrackModeListener, UCameraTrackModeMotionKnot, UCameraTrackModeMotionPhase, UCameraTrackModeMotionProfile, UCameraTrackModeMotionSample, UCameraTrackModePath, UCameraTrackModePointMesh, UCameraTrackModePreview, UCameraTrackModeReadyResources, UCameraTrackModeTrackImport, UCameraTrackModeViewCallbacks, UCameraTrackModeViewHandle, UCameraTrackModeViewState };
