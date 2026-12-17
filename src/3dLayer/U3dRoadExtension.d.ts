// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { UAnalyRoadConnection, UAnalyRoadData } from "../analy/UAnalyRoad.js";
import type { UCssBilboard } from "../annotation/UCssBilboard.js";
import type { UGroup } from "../core/UGroup.js";
import type { UMesh } from "../core/mesh/UMesh.js";
import type { GeoPosition, WorldPositionVector3 } from "../types/global.js";

/**
 * 원점 목록을 따라 지형 위의 도로 면과 중앙선·차선을 만들고 양 끝 편집과 교차 구간 분할을 처리합니다.
 * 생성 시 line은 편도 차로 수, width는 차로 하나의 폭입니다. 인스턴스의 width에는 두 값을 곱한 편도 폭을 저장합니다.
 * 윗면에 중앙선·차선·흰색 가장자리선을 그리고 교차하는 두 도로의 개별 설정과 도로망 기본값에 따라 진입 정지선을 표시합니다.
 * 지형 또는 입력 높이에서 위로 15cm 두께를 줍니다.
 * 연결부 전용 객체는 createAbsorption()으로 두 도로의 경계와 차선을 잇습니다.
 */
declare class U3dRoadExtension {
    constructor(options: any);
    /**
     * 이 도로만의 차선 두께 배율입니다. null이면 도로망의 공통 배율을 사용합니다.
     *
     * @type {number | null}
     */
    lineWidthScale: number | null;
    /**
     * 이 도로에 지정한 교차로 방식입니다. null이면 상대 도로의 설정 또는 도로망의 기본값을 따릅니다.
     * 교차하는 두 도로의 노면을 함께 갱신하려면 setIntersectionMode()로 변경합니다.
     *
     * @type {'signal' | 'priority' | null}
     */
    intersectionMode: "signal" | "priority" | null;
    name: any;
    type: any;
    center: any[];
    coordinates: any[];
    origin: any[];
    vertices: any[];
    lines: any[];
    faces: any[];
    uvs: any[];
    nodes: any[];
    nodeGroup: UGroup;
    color: string;
    _imageTinted: boolean;
    line: number;
    width: number;
    height: number;
    image: any;
    dispatcher: any;
    _app: any;
    _drawArg: any;
    length: number;
    _layer: any;
    poi: any;
    _isAbsorption: any;
    material: three.MeshLambertMaterial[];
    geometry: three.BufferGeometry<three.NormalBufferAttributes, three.BufferGeometryEventMap>;
    mesh: UMesh;
    _show: boolean;
    _editPoints: UGroup;
    /**
     * 두 도로에서 지정한 끝을 연결하는 도로 면과 차선을 이 연결부 객체에 생성합니다.
     * 두 도로의 방향과 차로 수에 따라 연결할 선과 경계점을 선택합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road1 첫 번째 도로
     * @param {import('@U3dRoadExtension').U3dRoadExtension} road2 두 번째 도로
     * @param {Array<string>} type 도로 순서대로 지정한 두 연결 위치(`start` 또는 `end`)
     * @returns {Promise<void>} 연결부 생성 시 이행하고 연결 위치나 도로 경계가 유효하지 않으면 거절하는 Promise
     */
    createAbsorption(road1: U3dRoadExtension, road2: U3dRoadExtension, type: Array<string>): Promise<void>;
    /**
     * 도로의 시작 또는 끝에 원점을 추가하고 중심선과 지형 높이를 갱신합니다.
     *
     * @param {WorldPositionVector3} point 추가할 월드 좌표
     * @param {string} [type='end'] 추가 방향(`start` 또는 `end`)
     * @returns {boolean} 첫 점을 받거나 갱신하면 true, 끝점이 겹치거나 중심선·곡선을 만들 수 없으면 false
     */
    addPoint(point: WorldPositionVector3, type?: string): boolean;
    /**
     * 선택한 쪽의 끝 구간을 제거하고 남은 끝점과 새 위치 사이의 거리에 따라 구간을 다시 구성합니다.
     *
     * @param {WorldPositionVector3} point 축소할 위치
     * @param {string} [type='end'] 축소 방향(`start` 또는 `end`)
     * @returns {boolean} 도로 갱신 결과. 중심점이 부족하면 false
     */
    reducePoint(point: WorldPositionVector3, type?: string): boolean;
    /**
     * 이미지를 불러와 도로 윗면에만 같은 텍스처를 적용합니다.
     *
     * @param {string} imageUrl 도로 이미지 URL
     * @returns {Promise<void>} 텍스처 적용 시 이행하고 로드 또는 적용 실패 시 거절하는 Promise
     */
    setRoadImage(imageUrl: string): Promise<void>;
    _roadImageUrl: string;
    /**
     * 생성자와 같은 차로당 폭을 받아 편도 전체 폭과 도로 형상을 갱신합니다.
     *
     * @param {number} width 차로 하나의 폭. 유한한 양수만 반영합니다.
     */
    setWidth(width: number): void;
    /**
     * 일반 도로의 편도 차로 수와 차로당 폭을 함께 변경하고 연결부와 교차로를 다시 계산합니다.
     * 연결부의 차로 수와 폭은 양쪽 도로가 결정하므로 연결부에서는 이 호출을 무시합니다.
     * 숫자가 아니면 TypeError, 범위를 벗어나거나 편도 전체 폭이 유한하지 않으면 RangeError가 발생합니다.
     *
     * @param {number} line 편도 차로 수를 나타내는 양의 안전 정수
     * @param {number} [width] 월드 좌표 기준 차로 하나의 폭. 유한한 양수이며 생략 시 기존 차로당 폭 유지
     */
    setLanes(line: number, width?: number): void;
    /**
     * 이 도로 또는 연결부의 윗면 색상을 바꾸고 노면 표시와 측면 색상은 유지합니다.
     * 문자열이 아니면 TypeError, 6자리 16진수 색상 형식에 맞지 않으면 RangeError가 발생합니다.
     *
     * @param {string} color 대소문자를 구분하지 않는 #rrggbb 형식의 노면 색상
     */
    setColor(color: string): void;
    /**
     * 이 도로 또는 연결부의 중앙선·차로 구분선·가장자리선·정지선 두께를 조절합니다.
     * null을 전달하면 도로망의 현재 배율을 다시 따릅니다. 도로망이 없으면 1배를 사용합니다.
     * 숫자나 null이 아니면 TypeError, 유한하지 않거나 범위를 벗어나면 RangeError가 발생합니다.
     *
     * @param {number | null} scale 0.5 이상 2 이하의 배율 또는 개별 설정을 해제하는 null
     */
    setLineWidthScale(scale: number | null): void;
    /**
     * 이 도로가 지나는 교차로의 표시 방식을 지정합니다. null을 전달하면 개별 지정을 해제합니다.
     * 실제 적용 방식이 달라진 교차로에서는 양쪽 도로의 정지선과 노면을 함께 갱신합니다.
     * 문자열이나 null이 아니면 TypeError, 지원하지 않는 문자열이면 RangeError가 발생합니다.
     *
     * @param {'signal' | 'priority' | null} mode 신호, 비신호(주도로 우선) 또는 개별 설정 해제
     */
    setIntersectionMode(mode: "signal" | "priority" | null): void;
    /**
     * 두 도로가 만날 때 적용할 교차로 방식을 반환합니다. 상대 도로를 생략하면 이 도로의 설정과 기본값만 확인합니다.
     * 한쪽만 지정하면 그 값을 사용하고 양쪽이 서로 다른 방식을 지정하면 신호 방식을 우선합니다.
     * 양쪽 모두 지정하지 않으면 도로망의 기본값을 사용하며 연결된 분석이 없으면 신호 방식을 사용합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} [other] 같은 도로망에서 교차하는 상대 도로
     * @returns {'signal' | 'priority'} 적용할 교차로 방식
     */
    getIntersectionMode(other?: U3dRoadExtension): "signal" | "priority";
    /**
     * 중심선 보간과 텍스처 반복에 사용하는 간격을 설정하고 도로 형상을 갱신합니다.
     *
     * @param {number} height 선분을 나누는 기준 간격. 유한한 양수만 반영합니다.
     */
    setHeight(height: number): void;
    /**
     * 입력 배열을 보관하고 각 위경도 좌표를 월드 좌표로 변환해 기존 도로 끝에 추가합니다.
     *
     * @param {Array<GeoPosition>} coordinates 순서대로 추가할 위경도 좌표
     */
    setCoordinates(coordinates: Array<GeoPosition>): void;
    /**
     * 윗면의 차선을 포함한 도로를 표시합니다.
     */
    show(): void;
    /**
     * 윗면의 차선을 포함한 도로를 숨깁니다.
     */
    hide(): void;
    /**
     * 도로 라벨의 표시 상태를 반환합니다.
     *
     * @returns {boolean} 라벨이 존재하고 표시 중이면 true
     */
    isVisibleLabel(): boolean;
    /**
     * 현재 도로 이름으로 라벨을 생성해 지도에 추가합니다.
     *
     * @param {import('three').Vector3Like} [position] 라벨의 월드 좌표. 생략하면 도로 경계 상자의 중심 또는 첫 원점
     */
    setLabel(position?: three.Vector3Like): void;
    /**
     * 편집점 그룹이 있으면 선택용 구와 해당 자원을 제거합니다.
     */
    removeEditPoints(): void;
    /**
     * 지도에서 도로 라벨을 제거하고 라벨 참조를 해제합니다.
     */
    removeLabel(): void;
    /**
     * 등록된 도로 라벨을 숨깁니다.
     */
    hideLabel(): void;
    /**
     * 도로 라벨을 표시합니다. 라벨이 없으면 현재 이름으로 생성합니다.
     */
    showLabel(): void;
    /**
     * 기존 라벨을 제거하고 현재 도로 이름과 중심 위치로 다시 생성합니다.
     */
    updateLabel(): void;
    /**
     * 노드 표시 그룹을 주석 장면에 추가합니다.
     */
    showNodeArea(): void;
    /**
     * 노드 표시 그룹을 주석 장면에서 분리합니다.
     */
    hideNodePoint(): void;
    /**
     * 도로 이름을 변경합니다. 기존 라벨에 새 이름을 반영하려면 updateLabel()을 호출하십시오.
     *
     * @param {string} newName 새 도로 이름
     */
    editName(newName: string): void;
    /**
     * 도로 원점에 메시의 이동량을 더한 뒤 위경도 좌표로 변환합니다.
     *
     * @returns {Array<GeoPosition>} 원점 순서대로 변환한 좌표 목록
     */
    getCoordinates(): Array<GeoPosition>;
    /**
     * 도로를 저장할 때 쓸 원점 좌표, 차로당 폭, 차로 수, 간격과 표시 설정을 반환합니다.
     * 라벨이 있으면 표시 상태와 위치도 포함합니다.
     *
     * @returns {UAnalyRoadData & {name: string, visible: boolean} & Partial<{labelVisible: boolean, labelcenter: WorldPositionVector3}> | undefined} 도로 저장 데이터. 원점이 두 개 미만이면 undefined
     */
    getParam(): (UAnalyRoadData & {
        name: string;
        visible: boolean;
    } & Partial<{
        labelVisible: boolean;
        labelcenter: WorldPositionVector3;
    }>) | undefined;
    /**
     * 지형 높이를 다시 조회해 도로 바닥을 갱신합니다. 지형 자료가 없으면 입력 높이를 유지합니다.
     */
    updateHeightByTerrain(): void;
    /**
     * 도로 경계 상자의 중심에 메시 이동량을 반영합니다.
     *
     * @returns {WorldPositionVector3 | undefined} 월드 좌표로 나타낸 중심점. 결과 벡터가 없으면 undefined
     */
    getRoadCenter(): WorldPositionVector3 | undefined;
    /**
     * 입력점과 기존 중심선으로 도로 면, 교차 판정용 윤곽, 차선과 편집점 위치를 갱신합니다.
     * 원점이 두 개 미만이면 도로 면을 만들기 전에 true를 반환합니다.
     *
     * @param {WorldPositionVector3} [point] 새 원점. 생략하면 기존 중심선으로 갱신
     * @param {boolean} [updateHeight] 중심선과 도로 경계에 지형 높이를 반영할지 여부
     * @param {boolean} [isEnd] 새 점의 추가 방향. true이면 끝점, false이면 시작점
     * @returns {boolean} 입력 대기 또는 갱신 성공 시 true, 중심선이나 곡선 생성 실패 시 false
     */
    update(point?: WorldPositionVector3, updateHeight?: boolean, isEnd?: boolean): boolean;
    /**
     * 타일 내부의 중심점과 차선 높이를 다시 구하고 일반 도로 또는 연결부의 지형 보정 기준에 따라 메시를 갱신합니다.
     *
     * @param {{_minx: number, _maxx: number, _miny: number, _maxy: number}} tile 보정할 지형 타일의 월드 좌표 범위
     */
    updateHeightFromTerrain(tile: {
        _minx: number;
        _maxx: number;
        _miny: number;
        _maxy: number;
    }): void;
    _shapeVertices: WorldPositionVector3[];
    /**
     * 접합된 일반 도로와 연결부의 양 끝, 교차 도로 이름을 별도 배열에 담습니다.
     * 연결부를 조회하면 시작과 끝 순서를 유지하고 일반 도로를 조회하면 연결부 건너편을 찾습니다.
     *
     * @returns {{connections: Array<UAnalyRoadConnection>, intersections: Array<string>}} 도로 객체를 참조하지 않는 연결·교차 정보
     *
     * @ignore
     */
    _getRoadRelations(): {
        connections: Array<UAnalyRoadConnection>;
        intersections: Array<string>;
    };
    /**
     * 끝 단면을 공유하는 두 도로는 별도의 교차로를 만들지 않습니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} other 비교할 도로
     * @returns {boolean} 직접 접합 여부
     */
    _isConnectedTo(other: U3dRoadExtension): boolean;
    /**
     * 다른 연결부나 교차로에 쓰이지 않는 열린 끝인지 확인합니다.
     *
     * @param {string} end 자동으로 이을 도로 끝의 구분(`start` 또는 `end`)
     * @param {number} [trim=0] 접합을 위해 실제로 물릴 평면 거리
     * @returns {boolean} 해당 끝을 자동 연결 후보로 사용할 수 있는지 여부
     */
    _canAutoJoin(end: string, trim?: number): boolean;
    /**
     * 연결을 양쪽에서 해제합니다. 전체 장면을 비울 때에는 재생성 없이 교차 참조도 비웁니다.
     *
     * @param {boolean} [restore=true] 남는 도로의 노출된 끝을 다시 닫을지 여부
     */
    _detachConnections(restore?: boolean): void;
    /**
     * 교차 외곽의 평균 위치를 각 중심선에 투영해 위아래로 떨어져 있는 도로를 구별합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} other 상대 도로
     * @param {Array<import('three').Vector3>} contour 교차 외곽의 월드 좌표
     * @returns {boolean} 두 도로의 두께가 높이 방향으로 겹치는지 여부
     */
    _isLevelCrossing(other: U3dRoadExtension, contour: Array<three.Vector3>): boolean;
    /**
     * @returns {boolean} 면 또는 차선을 복원할 교차 이력이 있는지 여부
     */
    _hasIntersections(): boolean;
    /** 교차로의 표시 방식이 바뀌면 기존 교차 윤곽을 재사용해 노면만 교체합니다. */
    _refreshIntersectionMode(): void;
    /**
     * 전체 교차 재계산에 앞서 잘린 선과 노면을 원래의 단면으로 복원합니다.
     */
    _resetIntersections(): void;
    /**
     * 도로별 교차 영역을 등록합니다. 차선 분할이 모두 끝나면 기하를 한 번에 교체합니다.
     *
     * @param {import('@U3dRoadExtension').U3dRoadExtension} other 상대 도로
     * @param {Array<Array<import('three').Vector3>>} contours 월드 좌표로 닫힌 교차 윤곽 목록
     * @param {boolean} ownsSurface 신호 교차로의 면과 주도로 우선순위가 같을 때의 면을 담당하는지 여부
     * @param {boolean} [drawStopLine=true] 교차로 진입 차로의 정지선 표시 여부
     */
    _setIntersection(other: U3dRoadExtension, contours: Array<Array<three.Vector3>>, ownsSurface: boolean, drawStopLine?: boolean): void;
    /** 교차 영역이 바뀐 도로와 그 모서리를 공유하는 이웃의 변경분을 반영합니다. */
    _flushSurface(): void;
    /**
     * 각 점에 인접점과 진행 방향을 연결해 노드 목록에 추가하고 노드 표시용 구를 생성합니다.
     *
     * @param {Array<WorldPositionVector3>} [pointList] 노드 위치 목록. 생략하면 도로 원점 목록
     */
    createNodes(pointList?: Array<WorldPositionVector3>): void;
    /**
     * 노드 목록을 비우고 주석 장면에서 노드 표시 그룹을 제거한 뒤 참조를 해제합니다.
     */
    removeNodes(): void;
    /**
     * 이전 이름을 사용하는 호출에서도 노드와 표시 그룹을 제거합니다.
     *
     * @deprecated removeNodes()를 사용하십시오.
     */
    removeNoeds(): void;
    /**
     * 해당 방향의 중심선 두 점을 대체할 2차 베지어 곡선을 9등분합니다.
     *
     * @param {WorldPositionVector3} point 새로 추가한 월드 좌표
     * @param {boolean} [isEnd=true] 끝점 쪽이면 true, 시작점 쪽이면 false
     * @returns {Array<WorldPositionVector3> | undefined} 양 끝을 포함한 곡선 좌표. 제어점이나 곡선을 만들 수 없으면 undefined
     */
    computeCurve(point: WorldPositionVector3, isEnd?: boolean): Array<WorldPositionVector3> | undefined;
    /**
     * 중심선 끝의 두 점을 꺼내 새 구간과 이어지는 곡선의 제어점을 구성합니다.
     * 방향 변화가 130도를 넘으면 마지막 원점과 누적 거리를 되돌리고 각도 오류를 알립니다.
     *
     * @param {WorldPositionVector3} point 새 끝점
     * @returns {{p1: WorldPositionVector3, p2: WorldPositionVector3, p3: WorldPositionVector3} | undefined} 곡선 제어점. 점이 부족하거나 각도 제한을 넘으면 undefined
     */
    getCurvePoints(point: WorldPositionVector3): {
        p1: WorldPositionVector3;
        p2: WorldPositionVector3;
        p3: WorldPositionVector3;
    } | undefined;
    /**
     * 중심선 앞의 두 점을 꺼내 새 구간과 이어지는 곡선의 제어점을 구성합니다.
     * 방향 변화가 130도를 넘으면 첫 원점을 제거하고 누적 거리를 줄인 뒤 각도 오류를 알립니다.
     *
     * @param {WorldPositionVector3} point 새 시작점
     * @returns {{p1: WorldPositionVector3, p2: WorldPositionVector3, p3: WorldPositionVector3} | undefined} 곡선 제어점. 점이 부족하거나 각도 제한을 넘으면 undefined
     */
    getCurvePointsToStart(point: WorldPositionVector3): {
        p1: WorldPositionVector3;
        p2: WorldPositionVector3;
        p3: WorldPositionVector3;
    } | undefined;
    /**
     * 디버그 모드에서 도로 경계점은 빨간색으로, 중심점은 초록색으로 표시할 POI를 생성합니다.
     */
    debugVertex(): void;
    /**
     * 도로 시작 위치를 나타내는 빌보드를 생성합니다.
     *
     * @param {WorldPositionVector3} position 시작 표시를 둘 월드 좌표
     */
    startPoi(position: WorldPositionVector3): void;
    _startPoi: UCssBilboard;
    /**
     * 누적 거리를 표시하는 끝점 빌보드를 생성합니다. 1,000m를 초과하면 km 단위로 표시합니다.
     *
     * @param {WorldPositionVector3} position 거리 표시를 둘 월드 좌표
     */
    endPoi(position: WorldPositionVector3): void;
    _endPoi: UCssBilboard;
    /**
     * 기존 원점이 있으면 새 점과 기준점 사이의 최소 간격을 먼저 판정한 뒤 누적 길이 제한을 확인합니다.
     *
     * @param {WorldPositionVector3} point 추가할 월드 좌표
     * @param {WorldPositionVector3} [target] 거리 기준점. 생략하면 마지막 원점
     * @returns {number} 허용 시 0, 간격이 height의 두 배 미만이면 1, 누적 길이가 100km를 초과하면 2
     */
    checkDistance(point: WorldPositionVector3, target?: WorldPositionVector3): number;
    /**
     * 같은 차선의 구간 순서를 유지하면서 각 구간을 중앙선과 좌우 차선 순서로 정렬합니다.
     */
    sortLineAndMesh(): void;
    /**
     * 도로 이름과 편집 방향을 가진 선택용 구를 아직 연결되지 않은 끝에만 추가합니다.
     */
    createEditPoint(): void;
    /**
     * 교차점을 선의 진행 순서로 정렬하고 교차 영역 밖의 논리 선을 남깁니다.
     * 주도로 우선 방식에서는 노면을 그릴 때 주도로의 차로 구분 점선을 이어 줍니다.
     *
     * @param {import('three').Object3D} line 교차하는 중앙선 또는 차선 원본
     * @param {Array<GeoPosition>} points 교차 구간을 나타내는 위경도 좌표
     * @param {boolean} [defer=false] 분석에서 여러 선을 자를 때 노면 갱신을 마지막으로 미룰지 여부
     * @returns {Promise<Array<import('three').Object3D>>} 분할 후 도로 메시의 자식 배열로 이행하는 Promise
     */
    drawIntersection(line: three.Object3D, points: Array<GeoPosition>, defer?: boolean): Promise<Array<three.Object3D>>;
    /**
     * 교차 판정용 논리 선을 해제하고 윗면의 모든 노면 표시를 지웁니다.
     */
    removeAllLine(): void;
    #private;
}

export type { U3dRoadExtension };
