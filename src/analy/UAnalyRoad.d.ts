// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dRoadExtension } from "../3dLayer/U3dRoadExtension.js";
import type { U3dVectorLayer } from "../3dLayer/U3dVectorLayer.js";
import type { UAnaly, UAnalyCO } from "./UAnaly.js";
import type { U3dApp } from "../app/U3dApp.js";
import type { UGroup } from "../core/UGroup.js";
import type { UGizmoControls } from "../mode/UGizmoControls.js";
import type { Double_Array, GeoPosition, WorldPositionVector3 } from "../types/global.js";

/**
 * ~extends import('@UAnaly').UAnaly <br>
 *
 * 도로 생성·선택·끝점 편집과 교차로·병합 처리를 앱에 연결하는 분석 클래스입니다.
 *
 * @group analysis
 * @extends {UAnaly}
 *
 * @example
 * const roadAnaly = app.getAnalysis('Road');
 * roadAnaly.active();
 * roadAnaly.addRoad(1, 10);
 */
declare class UAnalyRoad extends UAnaly {
    /**
     * 도로 생성·선택·편집 분석의 기본 상태를 구성합니다. <br>
     * 앱은 setApp()으로 연결하며 부모 생성자에는 옵션을 전달하지 않습니다. <br>
     * intersectionMode는 도로망의 공통 방식으로 신호 교차로('signal', 기본값) 또는 비신호 교차로(주도로 우선, 'priority')를 지정합니다. <br>
     * drawStopLine이 false이면 두 방식 모두 정지선을 생략합니다. <br>
     * intersectionMode가 문자열이 아니면 TypeError, 지원하지 않는 문자열이면 RangeError가 발생합니다. <br>
     * scale·rotation은 설정값을 보관하며 이 클래스에서 도로 생성에 추가 적용하지 않습니다.
     *
     * @param {UAnalyRoadCO} [opt={}] 도로 분석 생성 옵션
     */
    constructor(opt?: UAnalyRoadCO);
    /**
     * 마우스 이동 등록 키입니다.
     *
     * @type {string | undefined}
     */
    _mouseMoveId: string | undefined;
    /**
     * 연계 벡터 레이어 원본입니다.
     *
     * @type {import('@union3d/3dLayer/U3dVectorLayer').U3dVectorLayer | undefined}
     */
    _layer: U3dVectorLayer | undefined;
    /**
     * 해제할 앱 입력의 종류·키 목록입니다.
     *
     * @type {Array<{type: string, id: string | null}>}
     */
    _eventKeys: Array<{
        type: string;
        id: string | null;
    }>;
    /**
     * 선택 도로·편집점 또는 병합 선택 배열 원본입니다.
     *
     * @type {import('@U3dRoadExtension').U3dRoadExtension | import('three').Mesh | Array<import('@U3dRoadExtension').U3dRoadExtension> | undefined}
     */
    _selected: U3dRoadExtension | three.Mesh | Array<U3dRoadExtension> | undefined;
    /**
     * 기즈모 편집 모드입니다.
     *
     * @type {string}
     */
    _editMode: string;
    /**
     * 이동 기준 구를 만들 때 전달하는 색상입니다.
     *
     * @type {import('three').ColorRepresentation}
     */
    color: three.ColorRepresentation;
    /**
     * 현재 도로 편집 기즈모입니다.
     *
     * @type {UGizmoControlsEx | undefined}
     */
    _control: UGizmoControlsEx | undefined;
    /**
     * 기즈모가 조작하는 숨김 기준 구입니다.
     *
     * @type {import('three').Mesh | undefined}
     */
    _controlObj: three.Mesh | undefined;
    /**
     * 기즈모 관련 앱 이벤트 해제 키입니다.
     *
     * @type {string | undefined}
     */
    _controlId: string | undefined;
    /**
     * 입력 중인 도로입니다.
     *
     * @type {import('@U3dRoadExtension').U3dRoadExtension | undefined}
     */
    _road: U3dRoadExtension | undefined;
    /**
     * 현재 도로 원본 목록입니다.
     *
     * @type {Array<import('@U3dRoadExtension').U3dRoadExtension>}
     */
    _roads: Array<U3dRoadExtension>;
    /**
     * 교차 정보 보관용 초기 배열입니다.
     *
     * @type {Array<{line: import('three').Object3D, points: Array<GeoPosition>}>}
     */
    _intersections: Array<{
        line: three.Object3D;
        points: Array<GeoPosition>;
    }>;
    /**
     * 교차로에 진입하는 차로의 정지선 표시 여부입니다.
     *
     * @type {boolean}
     */
    _isDrawStopLine: boolean;
    /**
     * 도로 메시를 연결하는 그룹입니다.
     *
     * @type {import('@union3d/core/UGroup').UGroup}
     */
    _roadGroup: UGroup;
    /**
     * 병합 그룹 참조입니다.
     *
     * @type {import('@union3d/core/UGroup').UGroup}
     */
    _absorptionGroup: UGroup;
    /**
     * 차선 그룹 참조입니다.
     *
     * @type {import('@union3d/core/UGroup').UGroup}
     */
    _roadLineGroup: UGroup;
    /**
     * 생성자에서 초기화하는 도로 색상 보관값입니다.
     *
     * @type {string}
     */
    _roadColor: string;
    /**
     * 이후 생성할 도로의 차선 수입니다.
     *
     * @type {number}
     */
    _roadLine: number;
    /**
     * 이후 생성할 도로의 차선당 폭입니다.
     *
     * @type {number}
     */
    _roadWidth: number;
    /**
     * 이후 생성할 도로의 높이 설정입니다.
     *
     * @type {number}
     */
    _roadHeight: number;
    /**
     * 생성 옵션의 스케일 원본을 보관하는 상태입니다.
     *
     * @type {import('three').Vector3Like}
     */
    _scale: three.Vector3Like;
    /**
     * 생성 옵션의 회전 원본을 보관하는 상태입니다.
     *
     * @type {import('three').Vector3Like}
     */
    _rotation: three.Vector3Like;
    /**
     * 끝 POI 보관 참조입니다.
     *
     * @type {import('three').Object3D | undefined}
     */
    _endPoi: three.Object3D | undefined;
    /**
     * 시작 POI 보관 참조입니다.
     *
     * @type {import('three').Object3D | undefined}
     */
    _startPoi: three.Object3D | undefined;
    /**
     * 레이어별 상태 보관 객체입니다.
     *
     * @type {Record<string, unknown>}
     */
    _layerMap: Record<string, unknown>;
    /**
     * 선택 가능한 편집점 원본 목록입니다.
     *
     * @type {Array<import('three').Object3D>}
     */
    _editPointGroup: Array<three.Object3D>;
    /**
     * 이후 생성할 도로의 텍스처 주소입니다.
     *
     * @type {string | undefined}
     */
    _roadImageUrl: string | undefined;
    /**
     * 마지막으로 구성한 격자 메시입니다.
     *
     * @type {import('three').Mesh | undefined}
     */
    _grid: three.Mesh | undefined;
    /**
     * 기즈모에서 놓은 직후 선택 한 번을 억제하는 상태입니다.
     *
     * @type {boolean}
     *
     * @ignore
     */
    _isGizmoMouseUp: boolean;
    name: any;
    /**
     * 도로 분석에 앱과 렌더링 실행 인자를 연결합니다.
     *
     * @override
     *
     * @param {import('@U3dApp').U3dApp} app 연결할 앱
     * @returns {this} 이 분석 객체
     */
    override setApp(app: U3dApp): this;
    /**
     * 분석을 활성화하고 POI 그룹을 주석 장면에 연결합니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    override active(): this;
    /**
     * 앱 입력과 기즈모를 해제하고 선택·편집점 표시를 정리합니다. <br>
     * 이미 비활성이면 아무 작업 없이 자신을 반환하며 진행 중 도로와 도로 목록은 유지합니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    override deactive(): this;
    /**
     * 연계할 벡터 레이어 원본을 저장합니다.
     *
     * @param {import('@union3d/3dLayer/U3dVectorLayer').U3dVectorLayer | undefined} layer 연계 벡터 레이어 원본
     * @returns {this} 이 분석 객체
     */
    setLayer(layer: U3dVectorLayer | undefined): this;
    /**
     * 설정한 벡터 레이어 원본을 반환합니다.
     *
     * @returns {import('@union3d/3dLayer/U3dVectorLayer').U3dVectorLayer | undefined} 설정된 레이어, 없으면 undefined
     */
    getLayer(): U3dVectorLayer | undefined;
    /**
     * 이후 생성할 도로의 텍스처 주소를 저장합니다. <br>
     * 기존 도로의 텍스처는 변경하지 않습니다.
     *
     * @param {string} url 이미지 주소
     * @returns {this} 이 분석 객체
     */
    setRoadImage(url: string): this;
    /**
     * 현재 도로와 이후 생성하는 도로의 중앙선·차로 구분선·가장자리선·정지선에 적용할 기본 두께를 조절합니다. <br>
     * 도로별로 지정한 배율은 유지하며 개별 설정을 해제하면 이 배율을 적용합니다. <br>
     * 차로 폭과 점선 간격은 유지하며 clearRoad() 후에도 배율을 유지합니다. <br>
     * 숫자가 아니면 TypeError, 유한하지 않거나 범위를 벗어나면 RangeError가 발생합니다.
     *
     * @param {number} scale 0.5 이상 2 이하의 두께 배율. 기본 두께는 1배
     * @returns {this} 이 분석 객체
     */
    setLineWidthScale(scale: number): this;
    /**
     * 도로별 배율을 지정하지 않은 도로에 적용하는 기본 차선 두께 배율을 반환합니다.
     *
     * @returns {number} 현재 두께 배율. 초기값은 1
     */
    getLineWidthScale(): number;
    /**
     * 현재 도로와 이후 생성할 도로의 공통 교차로 방식을 지정합니다. clearRoad() 후에도 유지합니다. <br>
     * 교차하는 두 도로 모두 개별 설정이 없을 때 공통 방식을 사용합니다. 한쪽만 지정하면 그 설정을 따르고 양쪽의 개별 설정이 다르면 신호 방식을 적용합니다. <br>
     * 신호 방식은 모든 진입 차로에, 비신호 방식은 부도로 진입 차로에만 정지선을 표시합니다. <br>
     * 생성 시 drawStopLine을 false로 설정했다면 두 방식 모두 정지선을 생략합니다. <br>
     * T자에서는 이어지는 도로를 우선하고, 양쪽 조건이 같으면 폭이 넓은 도로, 폭까지 같으면 먼저 등록한 도로를 우선합니다. <br>
     * 문자열이 아니면 TypeError, 지원하지 않는 문자열이면 RangeError가 발생합니다.
     *
     * @param {'signal' | 'priority'} mode 신호 교차로('signal') 또는 비신호 교차로(주도로 우선, 'priority')
     * @returns {this} 이 분석 객체
     */
    setIntersectionMode(mode: "signal" | "priority"): this;
    /**
     * 도로망의 공통 교차로 방식을 반환합니다. 특정 교차로의 적용 방식은 해당 도로의 getIntersectionMode(other)로 조회합니다.
     *
     * @returns {'signal' | 'priority'} 공통 교차로 방식. 초기값은 'signal'
     */
    getIntersectionMode(): "signal" | "priority";
    /**
     * 현재 선택 원본을 반환합니다. <br>
     * 모드에 따라 도로·편집점 메시·병합 선택 배열을 반환합니다.
     *
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | import('three').Mesh | Array<import('@U3dRoadExtension').U3dRoadExtension> | undefined} 선택 원본, 선택 전에는 undefined
     */
    getSelected(): U3dRoadExtension | three.Mesh | Array<U3dRoadExtension> | undefined;
    /**
     * 진행 중 도로를 확정하고 클릭 선택 모드를 전환합니다. <br>
     * 이전 입력·기즈모를 먼저 해제하며 분석 자체를 활성화하지는 않습니다.
     *
     * @param {boolean} active 클릭 선택 모드를 켤지 여부
     * @returns {this} 이 분석 객체
     */
    setSelect(active: boolean): this;
    /**
     * 이전 입력·기즈모를 정리하고 클릭한 도로를 제거하는 모드를 등록합니다.
     *
     * @returns {this} 이 분석 객체
     */
    removeClickedRoad(): this;
    /**
     * 부모 정리 후 입력·기즈모·진행 도로·도로 목록·선택을 순서대로 정리합니다. <br>
     * 격자 이미지 자원의 해제까지 수행하는 API는 아닙니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    override clear(): this;
    /**
     * 현재 선택의 하이라이트를 끄고 선택을 해제합니다. <br>
     * 하이라이트 처리 중 동기 예외가 발생하면 선택 해제에 도달하지 않습니다.
     *
     * @returns {this} 이 분석 객체
     */
    clearSelect(): this;
    /**
     * 도로와 해당 도로에 접합된 자동·수동 연결부를 분리하고 남은 도로의 끝면과 편집점을 복원합니다. <br>
     * 자동 연결로 잘라 둔 끝점을 되돌리고 교차 영역이 바뀌면 남은 도로의 노면과 차선을 다시 계산합니다. <br>
     * 메시 자원을 직접 dispose하지 않습니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road 대상 도로 원본
     * @returns {this} 이 분석 객체
     */
    removeRoad(road: U3dRoadExtension): this;
    /**
     * 등록된 일반 도로나 연결부의 차로 수, 폭, 노면 색상, 개별 차선 두께 배율과 연결·교차 도로를 조회합니다. <br>
     * 색상은 선택 강조를 제외한 원래 노면 색상이며 개별 배율이 null이면 분석의 기본 배율을 사용합니다. <br>
     * intersectionMode는 이 도로에 지정한 개별 방식이며 지정하지 않으면 null입니다. <br>
     * 노면 이미지가 있으면 주소와 색상 적용 여부를, 라벨이 있으면 위치와 표시 여부를 포함합니다. <br>
     * 좌표는 위경도와 높이로 복사하므로 반환값을 변경해도 지도에 영향을 주지 않습니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road getRoads() 또는 선택 이벤트에서 얻은 도로
     * @returns {UAnalyRoadInfo | undefined} 도로 정보. 등록되지 않았거나 아직 그리는 도로이면 undefined
     */
    getRoadInfo(road: U3dRoadExtension): UAnalyRoadInfo | undefined;
    /**
     * 현재 도로망을 JSON.stringify()에 전달할 수 있는 새 객체로 반환합니다. <br>
     * 도로 등록 순서, 노면 색상, 공통·개별 차선 두께와 교차로 방식, 자동·수동 연결을 함께 보존합니다. <br>
     * 라벨의 위치와 표시 여부를 보존하며 노면 이미지는 주소로 저장합니다. <br>
     * 그리는 중이거나 도로 이름·연결 관계가 유효하지 않으면 오류를 던집니다. <br>
     * 불러오기와 동일하게 도로별 편도 차로 수와 예상 단면 수의 곱이 100,000을 넘으면 RangeError를 던집니다.
     *
     * @override
     *
     * @returns {UAnalyRoadNetwork} 버전 1 도로망 데이터
     */
    override save(): UAnalyRoadNetwork;
    /**
     * JSON.parse()로 읽은 도로망으로 현재 도로를 교체합니다. <br>
     * 새 도로의 형상과 연결을 준비하고 교차로를 다시 판정한 뒤 기존 입력 모드와 선택을 종료합니다. <br>
     * 도로별 색상이나 차선 두께 배율이 없는 파일에는 기본 노면색과 저장된 공통 배율을 적용합니다. <br>
     * 도로별 intersectionMode가 null이거나 생략된 경우 해당 도로의 교차로 방식을 미지정으로 복원합니다. <br>
     * 그리는 중이거나 형식·좌표·연결이 잘못되면 기존 도로를 유지하고 거절합니다. <br>
     * 과도한 버퍼 생성을 피하기 위해 도로별 편도 차로 수와 예상 단면 수의 곱은 100,000까지 허용합니다. <br>
     * 노면 이미지를 불러온 뒤 라벨 위치와 표시 여부를 복원합니다. 이미지 로딩에 실패하면 기존 도로를 유지합니다. <br>
     * 준비 중 도로를 추가·제거하거나 목록을 교체한 경우에도 불러오기를 취소합니다.
     *
     * @override
     *
     * @param {UAnalyRoadNetwork} data save()로 저장한 버전 1 도로망
     * @returns {Promise<this>} 새 도로망을 장면에 연결하면 이행하는 분석 객체
     */
    override load(data: UAnalyRoadNetwork): Promise<this>;
    /**
     * 단일 도로 데이터 또는 배열에서 도로를 생성하고 교차 갱신을 시작합니다. <br>
     * 좌표가 두 개 미만이면 입력을 무시하며 지정하지 않은 생성 설정은 현재 기본값을 사용합니다. <br>
     * line은 편도 차로 수이고 width는 차로 하나의 폭입니다. <br>
     * 교차·정렬 완료를 기다리지 않고 자신을 반환하며 동기 예외는 호출 지점에 전달합니다.
     *
     * @param {object | Array<object>} options UAnalyRoadData 필드의 단일 객체 또는 배열
     * @returns {this} 이 분석 객체
     *
     * @see UAnalyRoadData
     */
    setRoad(options: object | Array<object>): this;
    /**
     * 도로 그리기의 격자 평면을 구성하여 주석 장면에 연결합니다. <br>
     * 반환 Promise는 이미지 로딩 완료를 기다리지 않으며 늦은 로딩 실패는 이미 완료된 결과를 바꾸지 않습니다. <br>
     * 새 격자를 설정해도 이전 격자와 자원은 해제하지 않습니다.
     *
     * @param {string} url 이미지 주소
     * @param {number} [opacity=1] 격자 불투명도
     * @returns {Promise<void>} 격자 구성 완료. 이미지 로딩 완료는 기다리지 않음
     */
    setDrawGridImage(url: string, opacity?: number): Promise<void>;
    /**
     * 이미 구성한 격자의 표시 상태를 변경합니다. <br>
     * 격자가 없으면 아무 작업도 하지 않습니다.
     *
     * @param {boolean} [isShow=true] 격자를 표시할지 여부
     * @returns {this} 이 분석 객체
     */
    gridShow(isShow?: boolean): this;
    /**
     * 선택 도로 중심에 기즈모의 이동 기준 구를 구성합니다. <br>
     * 선택이 없으면 아무 작업도 하지 않으며 기존 기준 구는 장면에서만 분리합니다.
     *
     * @returns {this} 이 분석 객체
     */
    editPosition(): this;
    /**
     * 선택 도로와 이동 기준 구를 편집을 시작한 월드 위치로 되돌립니다.
     *
     * @returns {this} 이 분석 객체
     */
    resetGizmo(): this;
    /**
     * 이 분석이 등록한 앱 입력과 자체 리스너를 모두 비웁니다. <br>
     * 부모 메서드와 달리 개별 이벤트를 지정하는 인수를 받지 않습니다.
     *
     * @override
     *
     * @returns {this} 이 분석 객체
     */
    override removeEventListener(): this;
    /**
     * 도로 클릭 입력 모드를 등록합니다. <br>
     * 더블클릭으로 도로를 마치면 양 끝에서 진행 방향 차이가 30도 이하인 도로를 찾습니다. <br>
     * 두 끝 사이의 간격은 최대 8m이며, 양쪽 끝의 노면이 겹치면 최대 16m까지 살펴봅니다. <br>
     * 높이가 맞고 두 끝이 서로 마주 보며 여유 공간이 있으면 차로 수가 달라도 자동으로 연결합니다. <br>
     * 연결부는 getRoads() 목록에 추가되며 원래 입력한 위치와 차로 수를 보존합니다. <br>
     * 정의된 차선 수·폭만 갱신하며 비활성 상태이면 활성화합니다. <br>
     * 격자를 요청해도 그 구성 완료를 기다리지 않고 입력을 등록합니다.
     *
     * @param {number} [roadLine] 편도 차로 수
     * @param {number} [roadWidth] 차로 하나의 폭
     * @param {boolean} [useDrawGrid] 격자 생성을 요청할지 여부
     * @returns {this} 이 분석 객체
     */
    addRoad(roadLine?: number, roadWidth?: number, useDrawGrid?: boolean): this;
    /**
     * 현재 격자 메시 원본을 반환합니다.
     *
     * @returns {import('three').Mesh | undefined} 현재 격자, 없으면 undefined
     */
    getGrid(): three.Mesh | undefined;
    /**
     * 도로 끝점 편집 모드를 등록합니다. <br>
     * 공개 이름 edtiRoad를 유지하며 진행 중인 도로가 있으면 이유 값 없이 거절합니다. <br>
     * 완료는 입력 등록을 뜻하며 후속 편집 작업 완료를 기다리지 않습니다.
     *
     * @returns {Promise<void>} 편집 입력 등록 완료, 진행 도로가 있으면 이유 없이 거절
     */
    edtiRoad(): Promise<void>;
    /**
     * 도로 병합 선택 모드를 등록하고 선택 배열을 새로 구성합니다. <br>
     * 진행 중인 도로가 있으면 이유 값 없이 거절합니다. <br>
     * 완료는 선택 모드 등록을 뜻하며 실제 두 도로의 병합 완료는 아닙니다.
     *
     * @returns {Promise<void>} 병합 선택 입력 등록 완료, 진행 도로가 있으면 이유 없이 거절
     */
    combineRoad(): Promise<void>;
    /**
     * 현재 입력 중인 도로가 있는지 반환합니다.
     *
     * @returns {boolean} 진행 도로가 있으면 true
     */
    isDrawRoad(): boolean;
    /**
     * 입력 중인 도로의 마지막 구간을 되돌립니다. <br>
     * 원점이 두 개 이하이면 도로를 제거하고 그 외에는 중심선·원점과 끝 POI를 갱신합니다.
     *
     * @returns {this} 이 분석 객체
     */
    revertRoad(): this;
    /**
     * 직접 그린 도로와 자동·수동 연결부를 포함한 현재 도로 배열 원본을 반환합니다. <br>
     * 반환 배열의 외부 변경은 후속 분석에 반영됩니다.
     *
     * @returns {Array<import('@U3dRoadExtension').U3dRoadExtension>} 현재 도로 배열 원본
     */
    getRoads(): Array<U3dRoadExtension>;
    /**
     * 생성 중 도로를 확정한 뒤 도로 사이의 연결·교차 참조와 모든 도로의 라벨·노드·편집점을 분리합니다. <br>
     * 도로·편집점 배열을 교체하고 도로 그룹을 장면에서 분리합니다. <br>
     * 격자와 메시 자원을 직접 dispose하지 않습니다.
     *
     * @returns {this} 이 분석 객체
     */
    clearRoad(): this;
    /**
     * 현재 모든 도로의 라벨을 표시합니다.
     *
     * @returns {this} 이 분석 객체
     */
    showLabel(): this;
    /**
     * 현재 모든 도로의 라벨을 숨깁니다.
     *
     * @returns {this} 이 분석 객체
     */
    hideLabel(): this;
    /**
     * 이름이 일치하는 첫 도로 원본을 반환합니다.
     *
     * @param {string} name 조회할 도로 이름
     * @returns {import('@U3dRoadExtension').U3dRoadExtension | undefined} 첫 도로 원본, 없으면 undefined
     */
    getRoad(name: string): U3dRoadExtension | undefined;
    /**
     * 병합 도로를 먼저 등록하고 하위 병합 생성 완료를 기다립니다. <br>
     * 연결부와 다른 도로의 교차 영역을 반영한 뒤 연결한 두 끝점을 편집 대상에서 제외합니다. <br>
     * 하위 생성이 거절되거나 동기 예외를 던지면 임시 도로를 분리하고 원래 이유로 거절합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road1 첫 도로
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road2 둘째 도로
     * @param {Array<string>} type 각 도로의 start·end 조합
     * @returns {Promise<void>} 하위 병합 생성 완료 또는 원래 실패 이유
     */
    getAbsorption(road1: U3dRoadExtension, road2: U3dRoadExtension, type: Array<string>): Promise<void>;
    /**
     * 등록된 도로의 차로 수, 차로 폭 또는 표시 상태가 바뀌면 연결부까지 포함해 교차 영역을 다시 배분합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road 변경한 도로
     */
    _refreshRoadLayout(road: U3dRoadExtension): void;
    /**
     * 같은 높이에서 겹치는 두 도로의 차선을 분할하고 교차로 방식에 맞춰 겹치는 노면을 한 번만 그립니다. <br>
     * 이전 교차가 있으면 전체 교차 영역을 다시 계산하며 반환값에는 요청한 도로의 교차만 포함합니다. <br>
     * T자 교차 보정은 상대 도로에서 누락된 차선을 찾을 때만 사용하며 진입로의 실제 교차점은 유지합니다. <br>
     * 계산은 동기로 실행하므로 예외는 Promise 반환 전에 전달되며 교차가 없으면 빈 배열로 완료합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} last 새로 추가되거나 편집한 도로
     * @param {boolean} [isTRoad] T자 교차 보정을 수행할지 여부
     * @returns {Promise<Array<{line: import('three').Object3D, points: Array<GeoPosition>}>>} 원시 교차 목록, 교차가 없으면 빈 배열
     */
    getIntersections(last: U3dRoadExtension, isTRoad?: boolean): Promise<Array<{
        line: three.Object3D;
        points: Array<GeoPosition>;
    }>>;
    #private;
}

/**
     * ~extends UAnalyCO <br>
     *
     * 도로 분석 생성 옵션입니다.
     */
    type UAnalyRoadCO_Content = {
        /**
         * 도로 분석 이름
         */
        name?: string;
        /**
         * 교차로에 진입하는 차로에 정지선을 표시할지 여부
         */
        drawStopLine?: boolean;
        /**
         * 도로망의 공통 교차로 방식. 신호('signal') 또는 비신호(주도로 우선, 'priority')
         */
        intersectionMode?: "signal" | "priority";
        /**
         * 보관할 스케일 원본. 생략하면 각 축 1
         */
        scale?: three.Vector3Like;
        /**
         * 보관할 회전 원본. 생략하면 각 축 0
         */
        rotation?: three.Vector3Like;
    };

/**
     * ~extends UAnalyCO <br>
     *
     * 도로 분석 생성 옵션입니다.
     */
    type UAnalyRoadCO = Omit<Omit<UAnalyCO, never> & UAnalyRoadCO_Content, never>;

/**
     * ~extends import('@union3d/mode/UGizmoControls').UGizmoControls <br>
     *
     * 도로 편집이 사용하는 기즈모의 확장 계약입니다.
     */
    type UGizmoControlsEx = UGizmoControls & Omit<UAnalyRoadGizmoMembers, never>;

type IntersectionTarget = {
        name: string;
        _olGeom?: object;
        /**
         * 도로 중심선의 월드 좌표(EPSG:3857)
         */
        center?: Array<WorldPositionVector3>;
        /**
         * 차선의 월드 좌표(EPSG:3857)
         */
        points?: Array<WorldPositionVector3>;
    };

/**
     * 도로 기즈모가 사용하는 추가 멤버입니다.
     */
    type UAnalyRoadGizmoMembers = {
        /**
         * 표시 갱신
         */
        update: () => void;
        /**
         * 자원 해제
         */
        dispose: () => void;
        /**
         * 입력 등록
         */
        addEventListener: (arg0: string, arg1: Function) => void;
    };

/**
     * 저장·복원에 사용하는 도로 데이터의 필드입니다. <br>
     * setRoad()는 위치가 두 개 미만인 입력을 무시하며 그 외 필드는 새 도로의 기본값으로 보완합니다.
     */
    type UAnalyRoadData = {
        /**
         * 지리 좌표 목록
         */
        positions?: Array<GeoPosition>;
        /**
         * 차선당 폭
         */
        width?: number;
        /**
         * 편도 차로 수
         */
        line?: number;
        /**
         * 도로 생성의 높이 설정
         */
        height?: number;
        /**
         * 도로 텍스처 주소
         */
        imageUrl?: string;
    };

/**
     * 한쪽 끝에서 만나는 상대 도로와 연결부의 정보입니다.
     * 일반 도로에서는 연결부 건너편 도로를, 연결부에서는 그 끝에 직접 맞닿는 도로를 가리킵니다.
     */
    type UAnalyRoadConnection = {
        /**
         * 상대 일반 도로 이름
         */
        road: string;
        /**
         * 조회한 도로 쪽의 접합 위치
         */
        end: "start" | "end";
        /**
         * 상대 도로 쪽의 접합 위치
         */
        otherEnd: "start" | "end";
        /**
         * 연결부 이름
         */
        link: string;
        /**
         * 자동 연결 여부
         */
        automatic: boolean;
        /**
         * 상대 도로의 편도 차로 수
         */
        line: number;
        /**
         * 상대 도로의 차로 하나의 폭
         */
        width: number;
        /**
         * 자동 연결부에서 상대 도로를 분리할 때 되돌릴 중심선 끝 구간의 위경도 좌표
         */
        original?: Array<GeoPosition>;
    };

/**
     * 일반 도로나 연결부의 현재 형상과 관계를 JSON으로 옮길 수 있는 값으로 나타냅니다.
     * 연결부의 양 끝 차로 수와 폭은 connections에 저장하며 형상은 그 두 도로에서 다시 만듭니다.
     */
    type UAnalyRoadInfo = {
        /**
         * 도로망 안에서 고유한 이름
         */
        name: string;
        /**
         * 일반 도로 또는 연결부
         */
        kind: "road" | "connection";
        /**
         * 편도 차로 수. 연결부는 두 도로 중 큰 차로 수
         */
        line: number;
        /**
         * 차로 하나의 폭. 연결부는 최대 편도 폭을 최대 차로 수로 나눈 값
         */
        width: number;
        /**
         * 중심선 표본 간격
         */
        height: number;
        /**
         * 선택 강조를 제외한 노면 색상(#RRGGBB). 이전 파일에서 생략하면 기본 회색
         */
        color?: string;
        /**
         * 노면 이미지 주소. 이미지 파일 자체는 포함하지 않음
         */
        imageUrl?: string;
        /**
         * 이미지에 노면 색상을 곱할지 여부. 생략하면 이미지 원색 사용
         */
        imageTinted?: boolean;
        /**
         * 도로명 라벨의 위경도와 높이. 라벨이 없으면 생략
         */
        labelPosition?: GeoPosition;
        /**
         * 라벨 표시 여부. 숨긴 라벨도 위치와 함께 보존
         */
        labelVisible?: boolean;
        /**
         * 개별 차선 두께 배율(0.5~2). null이거나 생략하면 공통 배율 사용
         */
        lineWidthScale?: number | null;
        /**
         * 이 도로의 개별 교차로 방식. null이거나 생략하면 미지정
         */
        intersectionMode?: "signal" | "priority" | null;
        /**
         * 지도 표시 여부
         */
        visible: boolean;
        /**
         * T자 교차 판정 보정 여부
         */
        isTRoad: boolean;
        /**
         * 입력한 위경도 좌표. 연결부는 빈 배열
         */
        positions: Array<GeoPosition>;
        /**
         * 곡선과 자동 연결 끝점 조정을 반영한 중심선의 위경도 좌표. 연결부는 빈 배열
         */
        center: Array<GeoPosition>;
        /**
         * 연결한 도로 목록. 연결부에서는 시작과 끝 순서
         */
        connections: Array<UAnalyRoadConnection>;
        /**
         * 현재 같은 높이에서 교차하는 도로 이름 목록
         */
        intersections: Array<string>;
    };

/**
     * 도로 목록 순서와 노면 표시 설정을 함께 보존하는 도로망 파일 형식입니다.
     */
    type UAnalyRoadNetwork = {
        /**
         * 파일 형식 버전
         */
        version: 1;
        /**
         * 양쪽 도로 모두 개별 설정이 없을 때의 공통 교차로 방식
         */
        intersectionMode: "signal" | "priority";
        /**
         * 정지선 사용 여부
         */
        drawStopLine: boolean;
        /**
         * 개별 배율을 지정하지 않은 도로와 연결부에 적용하는 기본 두께 배율
         */
        lineWidthScale: number;
        /**
         * 등록 순서대로 정리한 일반 도로와 연결부
         */
        roads: Array<UAnalyRoadInfo>;
    };

/**
     * 자동 연결 중 원래 찍은 위치와 연결부가 사용할 단면 위치를 함께 보관합니다.
     */
    type UAnalyRoadJoinEnd = {
        /**
         * 연결할 일반 도로
         */
        road: U3dRoadExtension;
        /**
         * 사용할 끝
         */
        end: "start" | "end";
        /**
         * 연결 해제 시 원래 순서로 복원할 중심선 끝 구간의 점들
         */
        original: Array<three.Vector3>;
        /**
         * 연결부와 맞닿을 새 중심선 끝점
         */
        point: three.Vector3;
    };

/**
     * 선 하나와 해당 교차 구간의 원본 점입니다.
     */
    type UAnalyRoadIntersection = {
        /**
         * 교차 선 원본
         */
        line: three.Object3D;
        /**
         * 구간의 시작·끝점
         */
        points: Array<GeoPosition>;
    };

/**
     * 계산 도중 현재 앱을 읽는 제한된 상태입니다.
     */
    type UAnalyRoadAppContext = {
        /**
         * 현재 좌표 변환 앱
         */
        _app: U3dApp | undefined;
    };

/**
     * T자 보정 도중 앱·기존 도로 폭을 읽는 제한된 상태입니다.
     */
    type UAnalyRoadIntersectionContext = {
        /**
         * 현재 좌표 변환 앱
         */
        _app: U3dApp | undefined;
        /**
         * 현재 도로 목록
         */
        _roads: Array<U3dRoadExtension>;
    };

/**
     * 교차 선과 같은 인덱스의 반영 점 목록입니다.
     */
    type UAnalyRoadGroupedIntersections = {
        /**
         * 반영할 선 목록
         */
        lineGroup: Array<three.Object3D>;
        /**
         * 선별 원본 점 목록
         */
        pointList: Double_Array<GeoPosition>;
    };

export type { IntersectionTarget, UAnalyRoad, UAnalyRoadAppContext, UAnalyRoadCO, UAnalyRoadCO_Content, UAnalyRoadConnection, UAnalyRoadData, UAnalyRoadGizmoMembers, UAnalyRoadGroupedIntersections, UAnalyRoadInfo, UAnalyRoadIntersection, UAnalyRoadIntersectionContext, UAnalyRoadJoinEnd, UAnalyRoadNetwork, UGizmoControlsEx };
