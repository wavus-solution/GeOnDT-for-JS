// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { TempPalette } from "./U3dHeatGeometry.js";
import type { U3dSphere } from "./U3dSphere.js";

/**
 * 열원(Heat)의 셰이더·텍스처·색상 팔레트를 관리하는 매니저 클래스입니다. <br>
 * 대상 Object3D별로 열원 데이터를 모아 재질(material)에 열 오버레이 셰이더를 주입합니다. <br>
 * 보통 `U3dHeatGeometry`가 내부적으로 사용합니다. <br>
 */
declare class U3dHeatManager {
    /**
     * 임시 Vector3 (행렬 분해용) <br>
     *
     * @type {THREE.Vector3}
     *
     * @ignore
     */
    static "__#11845@#_TMP": three.Vector3;
    /**
     * 임시 Quaternion (행렬 분해용) <br>
     *
     * @type {THREE.Quaternion}
     *
     * @ignore
     */
    static "__#11845@#_TMP_Q": three.Quaternion;
    /**
     * 임시 Vector3 (스케일 추출용) <br>
     *
     * @type {THREE.Vector3}
     *
     * @ignore
     */
    static "__#11845@#_TMP_S": three.Vector3;
    /**
     * 온도 기반 팔레트를 설정하는 함수 <br>
     *
     * @param {Array<TempPalette>} palette 온도와 온도에 따른 색상을 담은 배열 <br>
     *
     * @ignore
     */
    setHeatPaletteByTemp(palette: Array<TempPalette>): void;
    /**
     * 색상 배열로 열원 색상 팔레트를 균등 간격으로 설정합니다. <br>
     * 배열의 색상들이 낮은 온도부터 높은 온도까지 균등하게 배치되어 보간됩니다. <br>
     * (최소 2개의 색상이 필요합니다.) <br>
     *
     * @param {Array<import('three').ColorRepresentation>} colors 색상 배열 (최소 2개) <br>
     */
    setHeatPalette(colors: Array<three.ColorRepresentation>): void;
    /**
     * 특정 대상(target)에 열원을 등록합니다. <br>
     * 등록된 대상의 재질에 열 오버레이가 반영되어, 열원의 온도·범위 영향을 받게 됩니다. <br>
     *
     * @param {import('@U3dSphere').U3dSphere} heat 열원 객체 <br>
     * @param {import('three').Object3D} target 대상 Object3D <br>
     */
    registerHeat(heat: U3dSphere, target: three.Object3D): void;
    /**
     * 특정 대상(target)에서 열원 등록을 해제합니다. <br>
     * 해당 대상에 남은 열원이 없으면 재질을 원래대로 복원하고, 남아 있으면 텍스처만 다시 구성합니다. <br>
     *
     * @param {import('@U3dSphere').U3dSphere} heat 열원 객체 <br>
     * @param {import('three').Object3D} target 대상 Object3D <br>
     */
    unregisterHeatTarget(heat: U3dSphere, target: three.Object3D): void;
    /**
     * 열원의 변경사항(온도·범위 등)을 그 열원에 등록된 모든 대상에 다시 반영합니다. <br>
     *
     * @param {import('@U3dSphere').U3dSphere} heat 열원 객체 <br>
     */
    update(heat: U3dSphere): void;
    #private;
}

/**
     * 팔레트 보간 정보 (정규화된 t, 색상, 투명도) <br>
     */
    type PaletteStop = {
        /**
         * 정규화된 위치 (0~1) <br>
         */
        t: number;
        /**
         * 색상 <br>
         */
        color: three.Color;
        /**
         * 투명도 <br>
         */
        opacity?: number;
    };

/**
     * 열원 셰이더 uniforms 객체 <br>
     */
    type HeatUniforms = {
        /**
         * 센서 데이터 텍스처 <br>
         */
        uSensorTex: {
            value: three.DataTexture | null;
        };
        /**
         * 센서 개수 <br>
         */
        uSensorCount: {
            value: number;
        };
        /**
         * 텍스처 width <br>
         */
        uSensorTexSize: {
            value: number;
        };
        /**
         * 최소 온도 <br>
         */
        uTempMin: {
            value: number;
        };
        /**
         * 최대 온도 <br>
         */
        uTempMax: {
            value: number;
        };
        /**
         * 100% 영향 반경 <br>
         */
        uInnerRadius: {
            value: number;
        };
        /**
         * 감쇠 구간 반경 <br>
         */
        uOuterRadius: {
            value: number;
        };
        /**
         * 전체 알파 <br>
         */
        uOpacity: {
            value: number;
        };
        /**
         * CPU에서 뷰 변환과 합성할 대상 월드 역행렬 <br>
         */
        targetWorldInv: three.Matrix4;
        /**
         * 현재 카메라의 뷰 좌표를 대상 로컬 좌표로 변환하는 행렬 <br>
         */
        uHeatViewToTarget: {
            value: three.Matrix4;
        };
        /**
         * 타겟 월드 스케일 <br>
         */
        uTargetScale: {
            value: three.Vector3;
        };
        /**
         * 팔레트 텍스처 <br>
         */
        uPaletteTex: {
            value: three.DataTexture;
        };
    };

/**
     * HeatGroup 엔트리. 타겟별 열원 정보를 관리한다. <br>
     */
    type HeatGroupEntry = {
        /**
         * 등록된 열원 Set <br>
         */
        heats: Set<U3dSphere>;
        /**
         * shader uniform 객체 <br>
         */
        uniforms: HeatUniforms | null;
        /**
         * 센서 데이터 텍스처 <br>
         */
        texture: three.DataTexture | null;
        /**
         * 대상 온도 범위에 맞춘 팔레트 텍스처 <br>
         */
        paletteTexture: three.DataTexture | null;
        /**
         * 센서 데이터 버퍼 <br>
         */
        buffer: Float32Array | null;
        /**
         * 선택 강조의 복원 대상을 포함한 원본 재질 백업 <br>
         */
        originM: Map<three.Mesh, three.Material | Array<three.Material>>;
        /**
         * 머터리얼 패치 여부 <br>
         */
        materialPatched: boolean;
    };

export type { HeatGroupEntry, HeatUniforms, PaletteStop, U3dHeatManager };
