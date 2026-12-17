// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dHeightXYZLayer } from "../3dLayer/U3dHeightXYZLayer.js";
import type { CustomLand, CustomLandCO } from "./CustomLand.js";
import type { UAnaly, UAnalyCO } from "./UAnaly.js";
import type { UBox3 } from "../core/UBox3.js";
import type { UDrawArg } from "../core/UDrawArg.js";
import type { UTerrainBounds, UTerrainBrushSample, UTerrainEditor } from "../core/height/UTerrainEditor.js";
import type { UDraw } from "../draw/UDraw.js";
import type { UTerrainStamp } from "../helpers/UTerrainStamp.js";
import type { UMapControls } from "../mode/UMapControls.js";
import type { Double_Array, GeoPosition, GeoPositionVector3, WorldPositionVector3 } from "../types/global.js";
import type { OLFeature, OLStyle } from "../types/ol.js";

/**
 * ~extends import('@UAnaly').UAnaly
 *
 * @group analysis
 * @extends {UAnaly}
 *
 * @tutorial {@link https://3d.geon.kr/doc/tutorial-official/customLand.html}
 *
 * @example
 * let analy = app.activeAnalysis('CustomLand');
 */
declare class UAnalyCustomLand extends UAnaly {
    /** @param {UAnalyCustomLandCO} [opt={}] */
    constructor(opt?: UAnalyCustomLandCO);
    /** @type {string} */ name: string;
    /**
     * @type {number}
     *
     * @ignore
     */ _maxArea: number;
    /**
     * @type {boolean}
     *
     * @ignore
     */ _endPoint: boolean;
    /**
     * @type {Array<{ x: number, y: number }>}
     *
     * @ignore
     */ _pickList: Array<{
        x: number;
        y: number;
    }>;
    /**
     * @type {number}
     *
     * @ignore
     */ _height: number;
    /**
     * @type {Array<import('@union3d/analy/CustomLand').CustomLand>}
     *
     * @ignore
     */ _customLandList: Array<CustomLand>;
    /**
     * @type {string}
     *
     * @ignore
     */ _selectType: string;
    /**
     * @type {import('three').Object3D | undefined}
     *
     * @ignore
     */ _drawAreaPoi: three.Object3D | undefined;
    /**
     * @type {Array<import('three').Object3D>}
     *
     * @ignore
     */ _areaPoi: Array<three.Object3D>;
    /**
     * @type {Array<import('three').Object3D>}
     *
     * @ignore
     */ _guidPoi: Array<three.Object3D>;
    /**
     * @type {Array<OLFeature>}
     *
     * @ignore
     */ _features: Array<OLFeature>;
    /**
     * @type {Record<string, OLFeature | undefined>}
     *
     * @ignore
     */ _topFeature: Record<string, OLFeature | undefined>;
    /**
     * @type {OLStyle | CustomLandStyleCO | undefined}
     *
     * @ignore
     */ _style: OLStyle | CustomLandStyleCO | undefined;
    /**
     * @type {OLStyle | undefined}
     *
     * @ignore
     */ _drawStyle: OLStyle | undefined;
    /**
     * @type {import('@union3d/draw/UDraw').UDraw | undefined}
     *
     * @ignore
     */ _draw: UDraw | undefined;
    /**
     * @type {import('three').Object3D | undefined}
     *
     * @ignore
     */ _iclineEdit: three.Object3D | undefined;
    /**
     * 브러시 편집, 실행 취소, 전체 편집 상태 저장에 사용하는 앱의 공통 지형 편집기를 반환합니다.
     *
     * @returns {import('@union3d/core/height/UTerrainEditor').UTerrainEditor} 연결된 공통 편집기
     * @throws {Error} 공통 편집기를 제공하는 앱이 연결되지 않은 경우
     *
     * @example
     * const editor = analy.getTerrainEditor();
     * const session = editor.beginSession({kind: 'add', definition: {
     *   ownerId: analy.name, region: null,
     *   operation: {kind: 'brush', mode: 'raise', radius: 20, strength: 1, samples: [{x: worldX, y: worldY}]}
     * }});
     * await editor.updateSession(session, {appendSamples: [{x: nextWorldX, y: nextWorldY}]});
     * await editor.commitSession(session).applied;
     */
    getTerrainEditor(): UTerrainEditor;
    /**
     * 마우스·펜 입력으로 지형을 높이거나 낮추거나 주변 높이에 맞춰 다듬는 브러시를 연결합니다.
     * mode·radius·strength·textureUrl을 복사해 보관하며 설정을 바꾸려면 다시 호출합니다.
     * raise·lower는 누른 시간에 따라 적용하고, smooth는 클릭 위치와 드래그 경로에 적용합니다.
     * raise·lower에서 textureUrl을 지정하면 실제로 편집한 획에 이미지를 붙입니다. 'default'는 기본 편집 지형 이미지입니다.
     * 다시 연결하면 진행 중인 획을 취소하고 새 설정으로 입력을 연결합니다.
     * 버튼을 떼면 확정하고 Escape는 취소합니다. null을 전달하면 입력과 커서를 해제하고 현재 획을 취소합니다.
     * 이전 획의 취소가 끝날 때까지 새 획을 시작하지 않으며 종료 반영은 finishBrushInput 또는 cancelBrushInput으로 기다립니다.
     *
     * @param {UAnalyCustomLandBrushInputOptions | null} options 입력 설정 또는 해제
     * @throws {Error} 앱 또는 브러시에 사용할 캔버스가 연결되지 않은 경우
     * @throws {TypeError} 입력 옵션·브러시 모드·텍스처 URL 또는 분석 이름이 올바르지 않은 경우
     * @throws {RangeError} 반경·강도가 양수 유한값이 아니거나 smooth 강도가 1보다 큰 경우
     *
     * @example
     * analy.setBrushInput({mode: 'raise', radius: 20, strength: 1, textureUrl: 'default'});
     */
    setBrushInput(options: UAnalyCustomLandBrushInputOptions | null): void;
    /**
     * 현재 브러시 획의 입력을 즉시 멈추고 남은 표본을 확정합니다.
     *
     * @returns {Promise<void>} 획의 확정 또는 이전 입력의 종료 반영 완료
     */
    finishBrushInput(): Promise<void>;
    /**
     * 현재 브러시 획의 입력을 즉시 멈추고 획 시작 전 표면으로 복원합니다.
     *
     * @returns {Promise<void>} 획의 취소 또는 이전 입력의 종료 반영 완료
     */
    cancelBrushInput(): Promise<void>;
    /**
     * 드래그한 영역을 목표 높이로 바꾸는 동적 편집 입력을 연결합니다.
     * 입력을 시작할 때 읽은 설정을 한 획에 적용하고, 버튼을 놓으면 편집 한 건으로 확정합니다.
     * null을 전달하거나 입력을 다시 연결하면 진행 중인 획을 취소하고 기존 리스너를 해제합니다.
     *
     * @param {UAnalyCustomLandDynamicEditInputOptions | null} options 입력 설정 또는 해제
     * @throws {Error} 앱·공통 편집기·지도 캔버스가 연결되지 않은 경우
     * @throws {TypeError} 입력 옵션 또는 분석 이름이 올바르지 않은 경우
     */
    setDynamicEditInput(options: UAnalyCustomLandDynamicEditInputOptions | null): void;
    /**
     * 현재 동적 편집 획의 입력을 즉시 멈추고 확정 또는 취소 반영을 기다립니다.
     *
     * @param {boolean} [cancel=false] 획을 취소하고 편집 시작 전 지형을 복원할지 여부
     * @returns {Promise<void>} 획 또는 이전 입력의 종료 반영 완료
     */
    finishDynamicEditInput(cancel?: boolean): Promise<void>;
    /**
     * 분석 지역 그리기를 중단하는 함수 <br>
     * 클릭이벤트와 더블클릭 이벤트가 해제되고 그리기중이던 draw feature 들이 삭제됩니다.
     */
    stopDraw(): void;
    /**
     * 편집 순번을 확정한 뒤 앱 편집 집합과 공간 인덱스에 등록합니다.
     *
     * @param {import('@union3d/analy/CustomLand').CustomLand} customLand 등록할 편집 객체
     * @param {number} [sequence] 저장하거나 수정 전에 발급받은 순번(생략하거나 충돌하면 새 순번 발급)
     * @throws {TypeError} 기존 조회 함수를 재정의했거나 다른 공통 편집기에 연결된 객체인 경우
     */
    setCustomLandToApp(customLand: CustomLand, sequence?: number): void;
    areaPoiClear(): void;
    /**
     * 경사도 추가 분석
     * @param {import('three').Object3D} inclineEdit 선택된 모델
     *
     * @ignore
     */
    setInclineEdit(inclineEdit: three.Object3D): void;
    /**
     * 분석모드 스타일을 설정하는 함수
     * @param {OLStyle | CustomLandStyleCO} style
     *
     * @example
     * let style = new ol.style.Style({ image: ol.style.Circle, fill: ol.style.Fill, stroke: ol.style.Stroke });
     * analy.setStyle(style);
     */
    setStyle(style: OLStyle | CustomLandStyleCO): void;
    /**
     * 분석모드 draw 스타일을 설정하는 함수
     * @param {OLStyle} style OpenLayers 스타일 객체
     *
     * @example
     * let style = new ol.style.Style({ image: ol.style.Circle, fill: ol.style.Fill, stroke: ol.style.Stroke });
     * analy.setDrawStyle(style);
     */
    setDrawStyle(style: OLStyle): void;
    /**
     * 브러시 입력과 그리기 표시를 해제하고 옵션에 따라 편집 지형을 제거합니다.
     *
     * @override
     *
     * @param {boolean} [useRemoveEditLandAll=true] 분석영역 삭제 여부
     */
    override clear(useRemoveEditLandAll?: boolean): void;
    /**
     * 편집 지형의 GeoVertex 좌표를 반환하는 함수
     * @return {Array<{ x: number, y: number }>} GeoVertex 좌표 리스트
     */
    getGeoVertex(): Array<{
        x: number;
        y: number;
    }>;
    /**
     * 해당 바운딩 박스에 고도 값이 있는지 확인하는 함수
     * @param {import('@union3d/core/UBox3').UBox3} box 바운딩박스
     * @return {boolean}
     */
    checkHeightByLayer(box: UBox3): boolean;
    /**
     * 생성 파라미터와 적용 순번을 반환합니다.
     *
     * @returns {Array<CustomLandCO & Partial<{ heightEditOrder: number; }>>} 생성 파라미터와 앱 내 우선순위
     * @throws {Error} 브러시 등 기존 저장 형식으로 표현할 수 없는 편집이 이 분석에 포함된 경우. 전체 상태는 getTerrainEditor().exportState()로 저장합니다.
     *
     * @example
     * param {
     *   name: 'customLand1', height: 50, inclineEdit: true, inclineRate: 10,
     *   geoVertex: [{x: 129.154, y: 35.164, z: 15}]
     * }
     */
    getParam(): Array<CustomLandCO & Partial<{
        heightEditOrder: number;
    }>>;
    /**
     * 위경도 외곽선을 가진 기존 저장 형식과 선택적 적용 순번을 복원합니다.
     *
     * @param {Array<CustomLandCO & Partial<{ heightEditOrder: number; }>>} param getParam으로 저장한 편집 지형 생성 옵션과 적용 순번
     *
     * @see CustomLandCO
     */
    setParam(param: Array<CustomLandCO & Partial<{
        heightEditOrder: number;
    }>>): void;
    /**
     * 커스텀 지형을 선택 시 선택 방식을 지정하는 함수 (Polygon OR Box)
     * @param {string} type 선택 방식 `Polygon` | `Box`
     */
    setSelectType(type: string): void;
    /**
     * 커스텀 지형의 feature 리스트를 반환하는 함수
     *
     * @override
     * @return {Array<OLFeature>} feature 리스트
     */
    override getFeatures(): Array<OLFeature>;
    /**
     * @deprecated  addCustomLand() 메서드를 사용하세요.
     *
     * @param {DataOPT_Input} options
     * @returns {Promise<void>} 추가 완료. 잘못된 입력이나 처리 오류는 거부합니다.
     */
    addEditLand(options: DataOPT_Input): Promise<void>;
    /**
     * @deprecated getCustomLandList() 메서드를 사용하세요.
     */
    getEditLand(): CustomLand[];
    /**
     * 편집한 지형을 추가하는 기능
     * @param {DataOPT_Input} options
     * @returns {Promise<void>} 추가와 화면 반영 완료. 활성 고도 배치 안에서는 등록 완료이며 최종 반영은 배치 종료가 기다립니다. 잘못된 입력이나 처리 오류는 거부합니다.
     *
     * @example
     * analy.addCustomLand({
     *   id: "editLand",
     *   height: 55,
     *   geoVertex: [{x: 129.154, y: 35.164, z: 15}]
     * });
     */
    addCustomLand(options: DataOPT_Input): Promise<void>;
    /**
     * 기존 편집의 순번을 유지하면서 지형을 수정합니다.
     *
     * @param {string} id 수정할 편집지형 ID
     * @param {DataOPT_Input} option 새 도형과 목표 높이(m)를 담은 편집 옵션
     * @returns {undefined | Promise<void>} 수정과 화면 반영 완료 또는 입력·대상 지형이 없으면 undefined. 활성 고도 배치 안에서는 등록 완료를 반환합니다.
     *
     * @example
     * analy.editCustomLand("editLand", { id: "editLand_update", height: 55, geoVertex: [{x: 129.154, y: 35.164, z: 15}] });
     */
    editCustomLand(id: string, option: DataOPT_Input): undefined | Promise<void>;
    /**
     * 편집된 지형 리스트를 반환하는 함수
     * @return {Array<import('@union3d/analy/CustomLand').CustomLand>}
     */
    getCustomLandList(): Array<CustomLand>;
    /**
     * 편집된 지형정보를 반환하는 함수
     * @param {string} id 편집지형 아이디값
     * @return {import('@union3d/analy/CustomLand').CustomLand | undefined}
     */
    getCustomLand(id: string): CustomLand | undefined;
    /** @param {string} id */
    removeEditLandById(id: string): void;
    /**
     * 해당 ID에 해당하는 편집된 지형을 초기화 하는 함수
     * @param {string} id 편집된 지형의 id
     */
    removeCustomLandById(id: string): void;
    /**
     * 이 분석의 편집 순번과 공간 등록을 해제하고 기존 방식으로 원본 지형을 재적용합니다.
     */
    removeEditLandAll(): void;
    /**
     * 편집된 모든 지형을 초기화하는 함수
     */
    removeCustomLandAll(): void;
    /**
     * 편집지형의 부피를 계산하는 함수
     * @param {string} id 편집지형 아이디값
     * @param {Function | undefined} [progressFunc]
     *
     * @example
     * analy.getVolume('customLand_ID').then(function(land){
     *   var volume = land.volume;
     *   var difference = land.getDifference();
     * });
     */
    getVolume(id: string, progressFunc?: Function | undefined): Promise<CustomLand>;
    cancelDrawFeature(): void;
    #private;
}

/**
     * addCustomLand/editCustomLand에 전달할 편집 지형 입력 옵션입니다.
     */
    type DataOPT_InputFields = {
        /**
         * 편집 지형의 고유 식별자. 미지정 시 GUID로 자동 생성
         */
        id?: string;
        /**
         * 편집 지형의 고도값 (양수: 지면 위, 음수: 지면 아래) (필수)
         */
        height: number;
        /**
         * getParam에서 저장한 앱 내 적용 순번. 0 이상 Number.MAX_SAFE_INTEGER 미만 안전한 정수. 생략하면 신규 순번을 발급하며 기존 편집 수정은 원래 순번을 유지
         */
        heightEditOrder?: number;
        /**
         * 경사면 편집 활성화 여부
         */
        inclineEdit?: boolean;
        /**
         * 내부 경사면 생성 여부. inclineEdit가 true일 때 함께 사용
         */
        insideIncline?: boolean;
        /**
         * 경사율. 중심점과 고도 차이에 곱해져 경사 깊이를 결정 (기본값: 1)
         */
        inclineRate?: number;
        /**
         * 경사면 외곽선 보간 정밀도. 값이 클수록 더 부드럽게 생성 (기본값: 10)
         */
        insidePrecision?: number;
        /**
         * 편집 지형 고도 데이터의 타일 레벨
         */
        dataLevel?: number;
        /**
         * 조회 목록에서 사용할 이름
         */
        name?: string;
        /**
         * 확정 후 편집 영역 텍스처 사용 여부
         */
        useTexture?: boolean;
        /**
         * 편집 영역 텍스처 URL
         */
        textureUrl?: string;
        /**
         * 체적 분석의 고정 표본 간격(m)
         */
        fixedResolution?: number | null;
    };

/**
     * 편집 지형 외곽선의 위경도 좌표는 geoVertex로 입력합니다. geoCoordinates도 호환 입력으로 허용합니다.
     */
    type DataOPT_Input = DataOPT_InputFields & ({
        geoVertex: Array<GeoPosition>;
        geoCoordinates?: Array<GeoPosition>;
    } | {
        geoVertex?: undefined;
        geoCoordinates: Array<GeoPosition>;
    });

/**
     * 편집 지형 내부 데이터 흐름 객체.
     * 입력 옵션(DataOPT_Input)에 setLandOption → setInclineLandOption → setDataOption 순으로
     * 좌표 변환·경계 박스·경사면·HeightXYZLayer 정보가 단계적으로 주입된다.
     * (주입 필드는 단계에 따라 존재 여부가 달라 모두 선택적으로 표기)
     */
    type DataOPT = {
        /**
         * 편집 지형의 고유 식별자
         */
        id?: string;
        /**
         * 외곽선 위경도 좌표 배열 (setLandOption에서 Vector3 변환본으로 갱신)
         */
        geoVertex?: Array<GeoPosition>;
        /**
         * 이전 입력과 저장 데이터 호환용 위경도 좌표. geoVertex가 우선합니다.
         */
        geoCoordinates?: Array<GeoPosition>;
        /**
         * 편집 지형의 고도값
         */
        height?: number;
        /**
         * 저장·복원할 앱 내 적용 순번. 0 이상 Number.MAX_SAFE_INTEGER 미만 안전한 정수이며 생략하면 신규 순번 발급
         */
        heightEditOrder?: number;
        /**
         * 경사면 편집 활성화 여부
         */
        inclineEdit?: boolean;
        /**
         * 내부 경사면 생성 여부
         */
        insideIncline?: boolean;
        /**
         * 경사율
         */
        inclineRate?: number;
        /**
         * 경사면 외곽선 보간 정밀도
         */
        insidePrecision?: number;
        /**
         * 편집 지형 고도 데이터의 타일 레벨
         */
        dataLevel?: number;
        /**
         * 내부 드로우 인자 객체. 좌표 변환 및 지형 높이 조회에 사용
         */
        drawarg?: UDrawArg;
        /**
         * 편집 영역의 중심 좌표 (월드 좌표계 기준). Z값은 해당 지점의 지형 높이
         */
        center?: WorldPositionVector3;
        /**
         * 편집 영역 전체를 감싸는 경계 박스
         */
        box?: UBox3;
        /**
         * 다각형을 구성하는 폐합 위경도 좌표 배열 ([경도, 위도, z] 형태)
         */
        geoRingCoordinates?: Double_Array<number>;
        /**
         * 편집 영역 외곽선의 월드 좌표 배열
         */
        vertex?: Array<WorldPositionVector3>;
        /**
         * 내부 사면의 평탄부가 안쪽 경계로 바뀌기 전의 입력 위경도 외곽선
         */
        oriVertex?: Array<GeoPositionVector3>;
        /**
         * 텍스처 매핑용 버퍼 확장 좌표. 비경사 모드일 때만 생성
         */
        textureGeoVertex?: Array<GeoPositionVector3>;
        /**
         * 내부 경사면 생성 실패 여부
         */
        insideError?: boolean;
        /**
         * 경사면 두께값. 중심점 Z값과 고도 중 큰 값 기준으로 계산
         */
        inclineBevelThickness?: number;
        /**
         * 경사면 외곽 폴리곤 축소 크기. inclineBevelThickness × inclineRate
         */
        inclineBevelSize?: number;
        /**
         * 경사면 외곽선의 월드 좌표 배열
         */
        inclineVertex?: Array<WorldPositionVector3>;
        /**
         * 경사면 외곽선의 위경도 좌표 배열
         */
        inclineGeoVertex?: Array<GeoPositionVector3>;
        /**
         * 경사면 시각화용 외곽 버퍼 지리 좌표 배열
         */
        drawGeoVertex?: Array<GeoPositionVector3>;
        /**
         * 경사면 영역의 경계 박스
         */
        inclineBox?: UBox3;
        /**
         * 편집 대상 HeightXYZLayer의 base URL
         */
        url?: string;
        /**
         * 레이어의 단위 높이값 (기본값: 4)
         */
        unitHeight?: number;
        /**
         * 편집 영역을 포함하는 레이어
         */
        dataLayer?: U3dHeightXYZLayer;
        /**
         * UMF 1.x에 적용하는 레이어 전역 고도 복원 배율 (기본값: 1.0)
         */
        heightScale?: number;
        /**
         * UMF 1.x에 적용하는 레이어 전역 고도 복원 오프셋 (기본값: 0.0)
         */
        heightOffset?: number;
        /**
         * 확정 전 임시 저장소에 보관한 도형 피처
         */
        preparedFeature?: OLFeature;
    };

/**
     * 편집지형 draw 스타일
     */
    type CustomLandStyleCO = {
        /**
         * 편집지형 draw 영역 채우기 색상
         */
        fill?: string;
        /**
         * 편집지형 draw 영역 외곽선(획) 색상
         */
        stroke?: string;
        /**
         * 편집지형 draw 영역 외곽선(획) 두께
         */
        width?: number;
        /**
         * 편집지형 draw 영역 반지름
         */
        radius?: number;
    };

/**
     * ~extends import('@UAnaly').UAnalyCO <br>
     * UAnalyCustomLand 생성자 옵션
     */
    type UAnalyCustomLandCO_Content = {
        /**
         * 분석 클래스 이름
         */
        name?: string;
        /**
         * 지형편집 영역제한 너비(km²)
         */
        maxarea?: number;
        /**
         * 편집지형 높이
         */
        height?: number;
        /**
         * 편집지형 draw 스타일
         */
        style?: CustomLandStyleCO;
        /**
         * 편집지형 draw 스타일
         */
        drawStyle?: any;
    };

/**
     * ~extends import('@UAnaly').UAnalyCO <br>
     * UAnalyCustomLand 생성자 옵션
     */
    type UAnalyCustomLandCO = Omit<Omit<UAnalyCO, never> & UAnalyCustomLandCO_Content, never>;

/**
     * 한 번 누르고 있는 동안 고정하는 지형 브러시 설정입니다.
     */
    type UAnalyCustomLandBrushSettings = {
        /**
         * 높이기, 낮추기, 주변 높이에 맞춰 다듬기
         */
        mode: "raise" | "lower" | "smooth";
        /**
         * 양수 지상 반경(m)
         */
        radius: number;
        /**
         * 높이기·낮추기는 양수 중심 높이 변화 속도(m/s), 다듬기는 주변 평균 높이의 반영 비율(0 초과 1 이하)
         */
        strength: number;
    };

/**
     * 분석에 연결된 앱에서 사용하는 연속 브러시 입력 옵션입니다.
     */
    type UAnalyCustomLandBrushInputOptions = {
        /**
         * 높이기, 낮추기, 주변 높이에 맞춰 다듬기
         */
        mode: "raise" | "lower" | "smooth";
        /**
         * 양수 지상 반경(m)
         */
        radius: number;
        /**
         * 높이기·낮추기는 양수 중심 높이 변화 속도(m/s), 다듬기는 주변 평균 높이의 반영 비율(0 초과 1 이하)
         */
        strength: number;
        /**
         * 높이기·낮추기 획에 적용할 이미지 URL. 'default'는 기본 편집 지형 이미지
         */
        textureUrl?: string;
        /**
         * 진행과 오류 메시지 수신
         */
        onStatus?: (arg0: string) => void;
        /**
         * 컨트롤러에 소유권을 넘길 원형 표시 생성 함수
         */
        createCursor?: () => UTerrainStamp;
    };

/**
     * 화면 입력과 편집 세션을 함께 종료하는 제어 함수입니다.
     */
    type UAnalyCustomLandBrushInput = {
        /**
         * 진행 중인 획의 입력을 즉시 멈추고 확정 반영까지 대기
         */
        finish: () => Promise<void>;
        /**
         * 진행 중인 획의 입력을 즉시 멈추고 미리보기 복원까지 대기
         */
        cancel: () => Promise<void>;
        /**
         * 입력 연결과 원형 표시를 해제하고 진행 중인 획을 취소
         */
        dispose: () => void;
    };

/**
     * 한 동적 편집 획의 사각형 크기, 높이와 텍스처 설정입니다.
     */
    type UAnalyCustomLandDynamicEditSettings = {
        /**
         * 사각형의 가로·세로 위경도 폭(도), 양수 유한값
         */
        sizeDegrees: number;
        /**
         * 목표 해발 고도(m), 유한값
         */
        height: number;
        /**
         * 획에 적용할 이미지 URL, null이면 텍스처 생략
         */
        textureUrl?: string | null;
    };

/**
     * 분석에 연결하는 동적 편집 입력 옵션입니다.
     */
    type UAnalyCustomLandDynamicEditInputOptions = {
        /**
         * 포인터 입력을 시작할 수 있는지 반환하는 함수
         */
        isEnabled: () => boolean;
        /**
         * 획 시작에 적용할 설정을 반환하는 함수
         */
        readSettings: () => UAnalyCustomLandDynamicEditSettings;
        /**
         * 입력과 반영 실패 수신 함수
         */
        onError: (error: unknown) => void;
    };

/**
     * 분석이 소유하는 동적 편집 입력 제어 함수입니다.
     */
    type UAnalyCustomLandDynamicEditInput = {
        /**
         * 입력을 멈추고 확정 또는 취소 반영까지 대기하는 함수
         */
        finish: (cancel: boolean) => Promise<void>;
        /**
         * 입력을 해제하고 남은 미리보기 취소까지 대기하는 함수
         */
        dispose: () => Promise<void>;
    };

/**
     * 동적 편집 중 수집한 영역과 포인터·미리보기 상태입니다.
     */
    type UAnalyCustomLandDynamicEditStroke = {
        /**
         * 입력을 시작한 포인터 ID
         */
        pointerId: number;
        /**
         * 사각형의 가로·세로 반폭(도)
         */
        halfSize: number;
        /**
         * 목표 해발 고도(m)
         */
        height: number;
        /**
         * 적용할 이미지 URL 또는 생략 표식
         */
        textureUrl: string | null;
        /**
         * 세션에 아직 전달하지 않은 월드 사각형 목록
         */
        pending: Array<UTerrainBounds>;
        /**
         * 연속 중복 입력을 거를 마지막 유효 사각형
         */
        lastRectangle: UTerrainBounds | null;
        /**
         * 첫 유효 영역을 반영할 때 시작한 편집 세션 ID
         */
        sessionId: string | null;
        /**
         * 진행 중인 획의 입력 또는 미리보기 실패
         */
        failure: {
            error: unknown;
        } | null;
        /**
         * 획 취소 요청 여부
         */
        cancelled: boolean;
        /**
         * 입력을 시작할 때 잠근 지도 제어기
         */
        control: UMapControls | undefined;
        /**
         * 지도 제어기의 기존 활성화 여부
         */
        controlEnabled: boolean | undefined;
        /**
         * 이전 획의 종료 대기
         */
        previous: Promise<void>;
        /**
         * 이전 획이 끝나 이 획을 편집기에 전달할 수 있는지 여부
         */
        ready: boolean;
        /**
         * 마지막 유효 영역을 수집한 화면 X(px)
         */
        lastClientX: number | null;
        /**
         * 마지막 유효 영역을 수집한 화면 Y(px)
         */
        lastClientY: number | null;
    };

/**
     * 컨트롤러가 독점하는 한 획의 입력과 반영 상태입니다.
     */
    type UAnalyCustomLandBrushStroke = {
        /**
         * 편집 세션 ID
         */
        id: string;
        /**
         * 입력 포인터 ID
         */
        pointerId: number;
        /**
         * 획 시작 시 복사한 설정
         */
        settings: UAnalyCustomLandBrushSettings;
        /**
         * 마지막 지형 위치
         */
        point: three.Vector3;
        /**
         * 마지막 압력
         */
        pressure: number;
        /**
         * 마지막 입력 수집 시각(ms)
         */
        time: number;
        /**
         * 아직 반영 요청하지 않은 표본
         */
        pending: Array<UTerrainBrushSample>;
        /**
         * 진행 중인 미리보기
         */
        applying: Promise<void> | null;
        /**
         * 미리보기 실패 원인
         */
        error: unknown;
        /**
         * 다듬기 첫 표본 또는 높이기·낮추기 양수 시간 표본 존재 여부
         */
        hasSamples: boolean;
        /**
         * 취소 요청 여부
         */
        cancelled: boolean;
        /**
         * 정본 확정 여부
         */
        committed: boolean;
        /**
         * 획 시작 시 지도 제어기
         */
        control: UMapControls | undefined;
        /**
         * 기존 지도 제어 상태
         */
        controlEnabled: boolean | undefined;
    };

export type { CustomLandStyleCO, DataOPT, DataOPT_Input, DataOPT_InputFields, UAnalyCustomLand, UAnalyCustomLandBrushInput, UAnalyCustomLandBrushInputOptions, UAnalyCustomLandBrushSettings, UAnalyCustomLandBrushStroke, UAnalyCustomLandCO, UAnalyCustomLandCO_Content, UAnalyCustomLandDynamicEditInput, UAnalyCustomLandDynamicEditInputOptions, UAnalyCustomLandDynamicEditSettings, UAnalyCustomLandDynamicEditStroke };
