// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { U3dApp } from "../app/U3dApp.js";
import type { createSpeedVolumeTask } from "./USpeedModelVolumeTaskClient.js";
import type { SpeedModelSurface } from "../worker/task/model/speedModel/USpeedModelSurfaces.js";

/**
 * 속도 모델의 입체 표시·절단·조회를 제공하는 공통 모듈.
 * 표시 제어 진입점은 createSpeedModelVolumeView이며 USpeedModelFilter.createVolumeView에서 호출한다.
 * 기존 createGridVolume은 같은 파일의 USpeedModelGridVolume을 반환한다.
 * 셰이더 조립은 GSpeedModelVolumeShader, 입체 추출 요청은 USpeedModelVolumeTaskClient가 관리한다.
 * 단면 뷰와 사선 절단에 쓰는 격자 외피는 USpeedModelSectionView가 관리한다.
 */
/**
 * 필터의 범례를 공유하는 입체 생성·절단·조회와 자원 수명을 한곳에서 관리한다.
 * @param {USpeedModelGridVolume} volume 필터가 만든 격자 표현
 * @param {SpeedModelVolumeViewOptions} input 표시 옵션
 * @param {{mesh?:import('three').Mesh,onDispose?:(keepWorker:boolean)=>void}} [owner] 원래 단면과 필터의 해제 알림
 * @param {typeof createSpeedVolumeTask} [taskFactory] 내부 이상체 계산 작업 생성 함수
 * @returns {SpeedModelVolumeView} 입체 제어·조회·해제 핸들
 * @throws {Error} 표시할 부모 그룹이 없거나 입체 생성에 실패한 경우
 */
declare function createSpeedModelVolumeView(volume: USpeedModelGridVolume, input: SpeedModelVolumeViewOptions, owner?: {
    mesh?: three.Mesh;
    onDispose?: (keepWorker: boolean) => void;
}, taskFactory?: typeof createSpeedVolumeTask): SpeedModelVolumeView;

/** 필터의 범례와 지도 투영을 공유하는 속도 격자의 입체 표현. 생성한 메시의 수명은 호출자가 관리한다. */
declare class USpeedModelGridVolume {
    /**
     * @param {SpeedVolumeGrid} grid 속도 격자
     * @param {import('three').Vector3} origin 수직 배율 적용 전의 월드 원점
     * @param {import('@U3dApp').U3dApp} app 지도 투영
     * @param {import('three').ShaderMaterial['uniforms']} uniforms 필터의 범례·등속선 설정
     * @param {boolean} absoluteVp 절대 P파 속도에 맞는 불투명도 적용 여부
     */
    constructor(grid: SpeedVolumeGrid, origin: three.Vector3, app: U3dApp, uniforms: three.ShaderMaterial["uniforms"], absoluteVp: boolean);
    grid: SpeedVolumeGrid;
    origin: three.Vector3;
    app: U3dApp;
    uniforms: {
        [uniform: string]: three.IUniform<any>;
    };
    absoluteVp: boolean;
    opacity: {
        value: number;
    };
    sectionOpacity: {
        value: number;
    };
    bandMask: {
        value: boolean;
    };
    bandFiltering: {
        value: boolean;
    };
    bandVisibility: {
        value: Float32Array<ArrayBuffer>;
    };
    bandOpacity: {
        value: Float32Array<ArrayBuffer>;
    };
    groundOrder: {
        value: number;
    };
    /** @type {WeakMap<import('three').Material,{transparent:boolean,depthWrite:boolean,forceSinglePass:boolean,opacity:{value:number},depth?:import('three').Material}>} */
    opacityMaterials: WeakMap<three.Material, {
        transparent: boolean;
        depthWrite: boolean;
        forceSinglePass: boolean;
        opacity: {
            value: number;
        };
        depth?: three.Material;
    }>;
    /** @type {WeakMap<import('three').Mesh,number>} */
    opacityDepthMeshes: WeakMap<three.Mesh, number>;
    /** @type {Set<ReturnType<USpeedModelGridVolume['createCutCursor']>>} */
    cutCursors: Set<ReturnType<USpeedModelGridVolume["createCutCursor"]>>;
    cursorGuide: {
        active: {
            value: number;
        };
        owner: {
            value: number;
        };
        point: {
            value: three.Vector3;
        };
        u: {
            value: three.Vector3;
        };
        v: {
            value: three.Vector3;
        };
        depth: {
            value: number;
        };
        useDepth: {
            value: boolean;
        };
        tint: {
            value: three.Color;
        };
    };
    cursorProbe: {
        uniforms: {
            speedProbeMode: {
                value: number;
            };
            speedProbeAlpha: {
                value: number;
            };
            speedProbeOwner: {
                value: number;
            };
            speedProbeTime: {
                value: number;
            };
            speedProbePixelRatio: {
                value: number;
            };
            speedProbeAnchor: {
                value: three.Vector2;
            };
            speedProbeColor: {
                value: three.Color;
            };
            speedProbeSize: {
                value: three.Vector4;
            };
            speedProbeFlags: {
                value: three.Vector4;
            };
            speedProbeLook: {
                value: three.Vector4;
            };
            speedProbeStrength: {
                value: three.Vector4;
            };
            speedProbeTiming: {
                value: three.Vector4;
            };
            speedProbeMotion: {
                value: three.Vector4;
            };
            speedProbePulse: {
                value: three.Vector4;
            };
            speedProbePulseOffset: {
                value: three.Vector2;
            };
            speedProbeTrailScreen: {
                value: three.Vector2[];
            };
            speedProbeTrail: {
                value: three.Vector4[];
            };
            speedProbeTrailCount: {
                value: number;
            };
        };
        samples: {
            position: three.Vector3;
            coordinate: three.Vector2;
            screen: three.Vector2;
            normal: three.Vector3;
            faceIndex: number;
            time: number;
            valid: boolean;
        }[];
        readonly options: {
            enabled: true;
            type: "probe";
            color: "#ffe5b0";
            radiusPx: 18;
            intensity: 0.85;
            coreSizePx: 5;
            ringWidthPx: 1.5;
            ringRadiusScale: 0.62;
            glowRadiusScale: 1.9;
            glowIntensity: 0.44;
            trailRadiusScale: 0.9;
            trailIntensity: 0.25;
            core: true;
            ring: true;
            glow: true;
            trail: true;
            trailDuration: 800;
            trailSamples: 16;
            trailInterval: 50;
            trailLengthPx: 128;
            pulse: true;
            pulseDuration: 900;
            pulseScale: 2.25;
            idleDelay: 250;
            breathing: true;
            breathingPeriod: 2800;
            breathingAmplitude: 0.22;
            fadeDuration: 180;
        };
        readonly radius: number;
        readonly pulseRadius: number;
        setOptions: (input: SpeedCursorIndicatorOptions) => void;
        hide: (immediate?: boolean) => void;
        show(position: three.Vector3, owner: number, screenPoint: three.Vector2, resolve: (samples: SpeedCursorProbeSample[]) => void, faceIndex?: number, normal?: three.Vector3): void;
        update: (time: any) => boolean;
        dispose(): void;
    };
    /** @type {import('three').DataTexture|undefined} */
    cursorProjection: three.DataTexture | undefined;
    domain: three.Box3;
    visibleBox: three.Box3;
    cut: {
        value: three.Vector3;
    };
    axisPlane: three.Vector4;
    thickness: number;
    /**
     * 원래 알파에 전체 불투명도를 곱하고 절단면에만 독립 불투명도를 함께 적용한다.
     * @param {import('three').Group} group 대상 입체
     * @param {number} opacity 불투명도(0~1)
     * @returns {void}
     */
    setOpacity(group: three.Group, opacity: number): void;
    /**
     * 전체 입체의 불투명도를 유지하며 절단면의 불투명도만 갱신한다.
     * @param {import('three').Group} group 대상 입체
     * @param {number} opacity 절단면 불투명도(0~1)
     * @returns {void}
     */
    setSectionOpacity(group: three.Group, opacity: number): void;
    /**
     * 조회점을 공유하되 구간 겉면은 삼각형을 따라 감싸는 짧은 십자선, 절단면은 좌표 안내선으로 표시한다.
     * @param {import('three').Mesh<import('three').BufferGeometry,import('three').MeshBasicMaterial>} mesh 절단면 또는 겉면
     * @param {import('three').Vector3} [u] 단면의 가로 방향
     * @param {import('three').Vector3} [v] 단면의 세로 방향
     * @returns 안내선의 원점·방향·표시와 숨김 함수
     */
    createCutCursor(mesh: three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>, u?: three.Vector3, v?: three.Vector3): {
        point: three.Vector3;
        u: three.Vector3;
        v: three.Vector3;
        active: {
            value: number;
        };
        surfaceId: number;
        /**
         * @param {import('three').Vector3} position 메시 로컬 좌표의 조회점
         * @param {import('three').Vector3} [normal] 외벽 조회면의 로컬 법선
         * @param {number} [faceIndex] 실제 교차 삼각형 번호
         */
        show(position: three.Vector3, normal?: three.Vector3, faceIndex?: number): void;
        hide(): boolean;
    };
    /**
     * 이전 조회 지점의 공유 안내선을 숨긴다.
     * @param {boolean} [immediate=true] 즉시 숨김 여부
     * @param {boolean} [keepProbe=false] 다음 교차점 조회 전 잔광 이력을 보관할지 여부
     * @param {boolean} [immediate=true] 즉시 숨김 여부
     * @param {boolean} [keepProbe=false] 다음 교차점 조회 전 잔광 이력을 보관할지 여부
     * @returns {boolean} 표시 중인 안내선을 숨겼는지 여부
     */
    clearCutCursor(immediate?: boolean, keepProbe?: boolean): boolean;
    /**
     * 기존 재질을 다시 만들지 않고 표면 발광과 십자선의 표현 설정을 변경한다.
     * @param {SpeedCursorIndicatorOptions} options 커서 설정
     * @returns {void}
     */
    setCursorIndicator(options: SpeedCursorIndicatorOptions): void;
    /**
     * @param {number} x 경도 격자 좌표
     * @param {number} y 위도 격자 좌표
     * @param {number} z 깊이 격자 좌표
     * @returns {import('three').Vector3} 원점 기준의 투영 좌표
     */
    localPoint(x: number, y: number, z: number): three.Vector3;
    /**
     * @param {number} x 경도 격자 좌표
     * @param {number} y 위도 격자 좌표
     * @param {number} z 깊이 격자 좌표
     * @returns {number} 입체 셰이더와 같은 위치의 보간값 또는 결측(NaN)
     */
    sample(x: number, y: number, z: number): number;
    /**
     * 커서와 단면이 같은 속도 구간의 표시 상태를 사용한다.
     * @param {number} value 검사할 실제 속도값
     * @returns {boolean} 해당 구간이 표시되는지 여부
     */
    isBandSampleVisible(value: number): boolean;
    /**
     * 유효값의 범례 구간에 적용할 알파를 읽는다. 결측의 기존 흰색 알파는 변경하지 않는다.
     * @param {number} value 실제 속도값 또는 NaN
     * @returns {number} 표시·구간 불투명도를 합친 배율
     */
    getBandSampleOpacity(value: number): number;
    /**
     * 절단면 셰이더와 같은 투영표·보간식으로 메시 로컬 위치의 격자값을 읽는다.
     * @param {import('three').Vector3} point 입체 원점 기준의 조회점
     * @param {ArrayLike<number>} rows 위도별 투영표
     * @param {number} [sectionRow] 수직 단면에서 이미 정해진 위도 격자 위치
     * @param {number} [bandIndex] MC 메시의 표시 구간. 원본 값의 구간 재분류로 기하 경계를 숨기지 않는다.
     * @param {boolean} [filterBands=true] 표시 구간으로 조회값을 거를지 여부
     * @param {number} [sectionDepth] 수평 마감면에서 이미 정해진 깊이 격자 위치
     * @returns {{x:number,y:number,z:number,value:number}|undefined} 격자 좌표와 속도값
     */
    sampleLocalPoint(point: three.Vector3, rows: ArrayLike<number>, sectionRow?: number, bandIndex?: number, filterBands?: boolean, sectionDepth?: number): {
        x: number;
        y: number;
        z: number;
        value: number;
    } | undefined;
    /**
     * 단면의 같은 면을 중복으로 그리지 않도록 입체를 미세하게 물리고 남는 범위를 갱신한다.
     * @param {'vertical'|'horizontal'|'all'} axis 절단 방향
     * @param {number} index 위도 또는 깊이 격자 번호
     */
    setAxisCut(axis: "vertical" | "horizontal" | "all", index: number): void;
    /**
     * 렌더링에 사용하는 보간 격자 좌표로 조회 교차점이 절단 후 남았는지 판단한다.
     * @param {import('three').Intersection<import('three').Mesh<import('three').BufferGeometry>>} hit 격자 외벽 교차점
     * @param {import('three').Vector3} [wallAxes] MC 마감면의 축 서명을 받을 벡터
     * @returns {import('three').Vector2|undefined} 남은 영역의 위도·심도 격자 좌표
     */
    getRetainedGridYZ(hit: three.Intersection<three.Mesh<three.BufferGeometry>>, wallAxes?: three.Vector3): three.Vector2 | undefined;
    /**
     * 남아 있는 이상체 또는 최상단 격자면에서 가장 가까운 교차점의 속도를 읽는다.
     * @param {import('three').Raycaster} raycaster 커서 광선
     * @param {import('three').Group} group 입체 그룹
     * @param {import('three').Plane} [plane] 임의 단면의 로컬 평면
     * @param {boolean} [activate=true] 조회 직후 안내선을 표시할지 여부
     * @param {boolean} [opaqueOnly=false] 중첩 단면을 완전히 가리는 본체만 조회할지 여부
     * @returns {SpeedVolumeSurfaceSample|undefined} 격자 좌표, 실제 교차점과 최상단 표시 여부
     */
    pickSurface(raycaster: three.Raycaster, group: three.Group, plane?: three.Plane, activate?: boolean, opaqueOnly?: boolean): SpeedVolumeSurfaceSample | undefined;
    /**
     * 잘려 나간 부분에 기존 경계선이 남지 않도록 남은 격자의 모서리만 표시한다.
     * @param {import('three').Group} group 입체 그룹
     * @returns {{update:(minY:number,minZ:number)=>void,dispose:()=>void}} 외곽선 갱신 및 복원 함수
     */
    createOutline(group: three.Group): {
        update: (minY: number, minZ: number) => void;
        dispose: () => void;
    };
    /**
     * 위도 단면 북쪽의 격자 외곽과 절단면을 표시하고 결측은 사선으로 구분한다.
     * @returns 외피 그룹과 격자 위도에 따른 갱신·자원 해제 함수
     */
    createShell(): {
        group: three.Group<three.Object3DEventMap>;
        update: (cut: number, preview?: boolean) => void;
        /** @param {import('three').Raycaster} raycaster 단면을 조회할 광선 */
        pickSample: (raycaster: three.Raycaster) => any;
        getCenter: () => any;
        /**
         * @param {boolean} visible 닫힌 절단면에 단계색을 적용할지 여부
         * @returns {void}
         */
        setSectionValuesVisible(visible: boolean): void;
        /**
         * @param {'all'|'vertical'|'horizontal'} direction 전체 형상 또는 절단 방향
         * @param {number} index 위도 또는 깊이 격자 위치
         * @param {boolean} [preview=false] 미리보기 여부
         */
        setCut: (direction: "all" | "vertical" | "horizontal", index: number, preview?: boolean) => void;
        dispose(): void;
    };
    /**
     * 우선 표시할 단면의 유효 셀이 겹치는 곳을 외벽과 절단면에서 함께 제외한다.
     * @param {import('three').Object3D} group 입체의 로컬 좌표계
     * @param {import('three').Mesh<import('three').BufferGeometry,import('three').MeshBasicMaterial>[]} meshes 외벽과 절단면
     * @param {ReturnType<USpeedModelGridVolume['createTextures']>['projection']} [projection] 공유할 위도 투영표
     * @param {{mask:Uint8Array,size:import('three').Vector3,hasCell:(x:number,y:number,z:number)=>boolean}} [cells] 유효 셀 마스크
     * @param {import('three').Vector4} [plane] 남겨진 영역의 로컬 평면 방정식
     * @returns 겹침 렌더링과 커서 조회에 사용하는 단면 영역
     */
    createSectionCoverage(group: three.Object3D, meshes: three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>[], projection?: ReturnType<USpeedModelGridVolume["createTextures"]>["projection"], cells?: {
        mask: Uint8Array;
        size: three.Vector3;
        hasCell: (x: number, y: number, z: number) => boolean;
    }, plane?: three.Vector4): {
        group: three.Object3D<three.Object3DEventMap>;
        domain: three.Box3;
        projection: three.DataTexture;
        texture: three.DataArrayTexture;
        plane: three.Vector4;
        addMesh: (mesh: three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>) => void;
        valueMap: three.IUniform<any>;
        mapLength: three.IUniform<any>;
        bandVisibility: {
            value: Float32Array<ArrayBuffer>;
        };
        bandOpacity: {
            value: Float32Array<ArrayBuffer>;
        };
        readonly filtering: boolean;
        readonly values: three.DataArrayTexture;
        readonly visible: boolean;
        /**
         * @param {typeof overlap} section 우선 표시할 겹침 영역
         */
        setOverlap(section: {
            visible: boolean;
            group: three.Object3D;
            domain: three.Box3;
            plane: three.Vector4;
            texture: three.DataArrayTexture;
            projection: three.DataTexture;
            filtering?: boolean;
            values?: three.DataArrayTexture;
            valueMap?: {
                value: number[];
            };
            mapLength?: {
                value: number;
            };
            bandVisibility?: {
                value: Float32Array;
            };
            bandOpacity?: {
                value: Float32Array;
            };
            contains: (point: three.Vector3) => boolean;
        }): void;
        /**
         * @param {import('three').Vector3} world 커서가 가리키는 좌표
         * @returns {boolean} 우선 표시할 격자가 가리는지 여부
         */
        hiddenAt(world: three.Vector3): boolean;
        /**
         * @param {import('three').Vector3} world 검사할 월드 좌표
         * @returns {boolean} 유효하고 절단 후 남은 격자에 포함되는지 여부
         */
        contains(world: three.Vector3): boolean;
    };
    /**
     * 유효 격자의 겉면을 단면과 같은 실제 속도값 및 단계색 설정으로 표시한다.
     * @returns {import('three').Mesh<import('three').BufferGeometry,import('three').MeshBasicMaterial>} 호출자가 해제할 겉면 메시
     */
    createGridValueSurface(): three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>;
    /**
     * 유효 격자의 외벽을 위도 또는 깊이에서 자르고 남은 셀의 절단면을 닫는다.
     * @returns 외벽 그룹과 방향·위치 갱신 및 자원 해제 함수
     */
    createValidGridShell(): {
        group: three.Group<three.Object3DEventMap>;
        coverage: {
            group: three.Object3D<three.Object3DEventMap>;
            domain: three.Box3;
            projection: three.DataTexture;
            texture: three.DataArrayTexture;
            plane: three.Vector4;
            addMesh: (mesh: three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>) => void;
            valueMap: three.IUniform<any>;
            mapLength: three.IUniform<any>;
            bandVisibility: {
                value: Float32Array<ArrayBuffer>;
            };
            bandOpacity: {
                value: Float32Array<ArrayBuffer>;
            };
            readonly filtering: boolean;
            readonly values: three.DataArrayTexture;
            readonly visible: boolean;
            /**
             * @param {typeof overlap} section 우선 표시할 겹침 영역
             */
            setOverlap(section: {
                visible: boolean;
                group: three.Object3D;
                domain: three.Box3;
                plane: three.Vector4;
                texture: three.DataArrayTexture;
                projection: three.DataTexture;
                filtering?: boolean;
                values?: three.DataArrayTexture;
                valueMap?: {
                    value: number[];
                };
                mapLength?: {
                    value: number;
                };
                bandVisibility?: {
                    value: Float32Array;
                };
                bandOpacity?: {
                    value: Float32Array;
                };
                contains: (point: three.Vector3) => boolean;
            }): void;
            /**
             * @param {import('three').Vector3} world 커서가 가리키는 좌표
             * @returns {boolean} 우선 표시할 격자가 가리는지 여부
             */
            hiddenAt(world: three.Vector3): boolean;
            /**
             * @param {import('three').Vector3} world 검사할 월드 좌표
             * @returns {boolean} 유효하고 절단 후 남은 격자에 포함되는지 여부
             */
            contains(world: three.Vector3): boolean;
        };
        /**
         * @param {import('three').Raycaster} raycaster 단면을 조회하는 광선
         * @returns {SpeedVolumeSurfaceSample|undefined} 유효 셀과 만난 위치 및 속도값
         */
        pickSample(raycaster: three.Raycaster): SpeedVolumeSurfaceSample | undefined;
        /**
         * @param {number} cut 위도 방향의 격자 위치
         * @param {boolean} [preview=false] 앞면을 간단한 메시와 격자 셰이더로 표시할지 여부
         */
        update: (cut: number, preview?: boolean) => void;
        getCenter: () => any;
        /**
         * @param {boolean} visible 닫힌 절단면에 단계색을 적용할지 여부
         * @returns {void}
         */
        setSectionValuesVisible(visible: boolean): void;
        /**
         * @param {'all'|'vertical'|'horizontal'} direction 전체 형상 또는 절단 방향
         * @param {number} index 위도 또는 깊이 격자 위치
         * @param {boolean} [preview=false] 미리보기 여부
         */
        setCut: (direction: "all" | "vertical" | "horizontal", index: number, preview?: boolean) => void;
        dispose(): void;
    };
    /**
     * 위도별 투영표와 속도 텍스처를 만들어 같은 입체와 절단면에서 공유한다.
     * @returns {{values:import('three').DataArrayTexture,projection:import('three').DataTexture}} 격자 텍스처
     */
    createTextures(): {
        values: three.DataArrayTexture;
        projection: three.DataTexture;
    };
    /**
     * MC 등속도면은 추출한 경계값으로 색을 정하고, 격자 외벽·절단면·커서 조회는 원본 격자를 보간한다.
     * @param {import('three').BufferGeometry} geometry 투영된 메시와 격자 gridYZ 속성
     * @param {ReturnType<USpeedModelGridVolume['createTextures']>} shared 공유 원본 텍스처
     * @param {number} bandIndex 추출된 구간 번호
     * @param {boolean} section 마감면인지 여부
     * @param {{value:boolean}} [hideMissingWalls] 실제 절단에서 격자 내부 결측을 닫는 수직면의 표시를 생략할지 여부
     * @param {{value:number,selected?:{value:Float32Array},mutedContext?:{value:boolean},ghostMix?:{value:number}}} [highlightedBand] 관심 구간 선택과 주변 색상 설정
     * @param {{value:boolean,detail:{value:number}}} [surfaceLighting] 관심 구간 겉면의 음영과 굴곡·윤곽 강조 설정
     * @param {{value:import('three').Vector2}} [sectionGrid] 축 마감면의 고정 위도·깊이 인덱스. 음수 축은 투영 좌표로 읽는다.
     * @returns {import('three').Mesh} 형상 소유권을 전달받은 메시
     */
    createCubeValueMesh(geometry: three.BufferGeometry, shared: ReturnType<USpeedModelGridVolume["createTextures"]>, bandIndex: number, section: boolean, hideMissingWalls?: {
        value: boolean;
    }, highlightedBand?: {
        value: number;
        selected?: {
            value: Float32Array;
        };
        mutedContext?: {
            value: boolean;
        };
        ghostMix?: {
            value: number;
        };
    }, surfaceLighting?: {
        value: boolean;
        detail: {
            value: number;
        };
    }, sectionGrid?: {
        value: three.Vector2;
    }): three.Mesh;
    /**
     * 후면의 실제 결측만 투명도 80%로 한 번 표시한다. 유효 속도와 흰색을 같은 표본에 누적하지 않는다.
     * 후면이 유효한 내부 결측까지 채우는 부피 복원이 아닌, 데이터 범위의 뒤쪽 참조 표현이다.
     * @param {ReturnType<USpeedModelGridVolume['createTextures']>} shared 볼륨이 소유한 격자·투영 텍스처
     * @returns {import('three').Mesh} 호출한 뷰가 해제하는 후면 결측 메시
     */
    createVsvMissingFill(shared: ReturnType<USpeedModelGridVolume["createTextures"]>): three.Mesh;
    /**
     * 카메라와 수직인 표본면을 뒤에서 앞으로 합성해 속도 격자 내부를 표시한다.
     * @param {import('three').BufferGeometry} [surface] 지정하면 해당 면에서 격자를 직접 조회한다.
     * @param {ReturnType<USpeedModelGridVolume['createTextures']>} [shared] 입체와 절단면이 공유하는 텍스처
     * @param {SpeedAnomalyThreshold} [anomaly] 기준 미만 유효값만 연속색으로 합성할 때의 기준
     * @param {{showValues:{value:boolean},level?:number}} [closure] 전체 속도색 표시 상태와 이상체 앞면의 하한
     * @param {{value:boolean}} [shallowVsv] 최상단 저속 구간을 입체 내부에서 추가로 표본화할지 여부
     * @param {ReturnType<typeof createVsvVolumeTransfer>} [transfer] Vsv 전용 불투명도 전달함수
     * @param {{enabled:{value:boolean},plane:{value:import('three').Vector4}}} [overlay] 볼륨을 자르지 않는 단면 중첩 설정
     * @returns {import('three').Mesh<import('three').BufferGeometry,import('three').MeshBasicMaterial>} 속도 격자를 그리는 메시
     */
    createBandMesh(surface?: three.BufferGeometry, shared?: ReturnType<USpeedModelGridVolume["createTextures"]>, anomaly?: SpeedAnomalyThreshold, closure?: {
        showValues: {
            value: boolean;
        };
        level?: number;
    }, shallowVsv?: {
        value: boolean;
    }, transfer?: ReturnType<typeof createVsvVolumeTransfer>, overlay?: {
        enabled: {
            value: boolean;
        };
        plane: {
            value: three.Vector4;
        };
    }): three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>;
    /**
     * 지표에 그린 선을 회전축으로 삼아 경사면, 입체 절단, 커서 조회에 같은 로컬 평면을 사용한다.
     * @param {import('three').Group} group 경계 중심 기준 입체 그룹
     * @param {ReturnType<USpeedModelGridVolume['createTextures']>} textures 공유하는 격자 텍스처
     * @param {boolean} [validGrid=false] 유효 셀 외벽을 사용하고 해당 셀에서만 절단면을 닫을지 여부
     * @param {number} [closeAt] 이상체 절단면을 닫을 속도 하한
     * @param {boolean} [closed=false] 유효 셀 외벽과 무관하게 절단면을 연속색으로 닫을지 여부
     * @returns 경사면 갱신 및 교차점 조회
     */
    createDrawnCut(group: three.Group, textures: ReturnType<USpeedModelGridVolume["createTextures"]>, validGrid?: boolean, closeAt?: number, closed?: boolean): {
        plane: three.Plane;
        mesh: three.Mesh<three.BufferGeometry<three.NormalBufferAttributes, three.BufferGeometryEventMap>, three.MeshBasicMaterial, three.Object3DEventMap>;
        sampleAt: (point: any) => {
            x: number;
            y: number;
            z: number;
            value: number;
        };
        body: three.Mesh<three.BufferGeometry<three.NormalBufferAttributes, three.BufferGeometryEventMap>, three.MeshBasicMaterial, three.Object3DEventMap>;
        bodyInset: number;
        coverage: {
            group: three.Object3D<three.Object3DEventMap>;
            domain: three.Box3;
            projection: three.DataTexture;
            texture: three.DataArrayTexture;
            plane: three.Vector4;
            addMesh: (mesh: three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>) => void;
            valueMap: three.IUniform<any>;
            mapLength: three.IUniform<any>;
            bandVisibility: {
                value: Float32Array<ArrayBuffer>;
            };
            bandOpacity: {
                value: Float32Array<ArrayBuffer>;
            };
            readonly filtering: boolean;
            readonly values: three.DataArrayTexture;
            readonly visible: boolean;
            /**
             * @param {typeof overlap} section 우선 표시할 겹침 영역
             */
            setOverlap(section: {
                visible: boolean;
                group: three.Object3D;
                domain: three.Box3;
                plane: three.Vector4;
                texture: three.DataArrayTexture;
                projection: three.DataTexture;
                filtering?: boolean;
                values?: three.DataArrayTexture;
                valueMap?: {
                    value: number[];
                };
                mapLength?: {
                    value: number;
                };
                bandVisibility?: {
                    value: Float32Array;
                };
                bandOpacity?: {
                    value: Float32Array;
                };
                contains: (point: three.Vector3) => boolean;
            }): void;
            /**
             * @param {import('three').Vector3} world 커서가 가리키는 좌표
             * @returns {boolean} 우선 표시할 격자가 가리는지 여부
             */
            hiddenAt(world: three.Vector3): boolean;
            /**
             * @param {import('three').Vector3} world 검사할 월드 좌표
             * @returns {boolean} 유효하고 절단 후 남은 격자에 포함되는지 여부
             */
            contains(world: three.Vector3): boolean;
        };
        /** @param {boolean} enabled 단면은 유지하며 연결된 입체를 실제로 자를지 여부 */
        setClippingEnabled(enabled: boolean): void;
        /**
         * @param {import('three').Mesh|import('three').LineSegments} object 절단할 메시 또는 경계선
         * @param {number} [inset=0] 절단면에서 남길 입체를 물릴 로컬 거리
         */
        clip(object: three.Mesh | three.LineSegments, inset?: number): void;
        /**
         * @param {number} angle 단면의 경사각(도)
         * @param {import('three').Vector3} point 지표에 그린 선 위의 월드 좌표
         * @param {import('three').Vector3} ground 남길 지표 방향의 수평 법선
         * @param {boolean} [preview=false] 격자 외곽을 기준으로 단면을 미리 그릴지 여부
         */
        update(angle: number, point: three.Vector3, ground: three.Vector3, preview?: boolean): void;
        setVisible(visible: any): void;
        getCenter: () => three.Vector3;
        /**
         * @param {import('three').Raycaster} raycaster 조회 광선
         * @param {boolean} [activate=true] 조회 직후 안내선을 표시할지 여부
         * @returns {SpeedVolumeSurfaceSample|undefined} 절단면의 표본과 교차점
         */
        pickSample(raycaster: three.Raycaster, activate?: boolean): SpeedVolumeSurfaceSample | undefined;
    };
    /**
     * 단면의 값·결측 마스크를 유지하고 절단축 양쪽 원본층으로 입체와 같은 사면체 값을 읽는다.
     * @param {import('three').Group} group 이상체와 같은 좌표계를 쓰는 그룹
     * @param {'vertical'|'horizontal'} axis 절단 방향
     * @param {number} [closeAt] 전체 단면을 끌 때 속도색으로 닫을 이상체의 하한
     * @param {boolean} [validGrid=false] 결측에 닿은 셀을 색상 단면에서 제외할지 여부
     * @param {boolean} [hatchMissing=false] 외피와 같은 사선으로 결측을 표시할지 여부
     * @returns {{mesh:import('three').Mesh<import('three').PlaneGeometry,import('three').MeshBasicMaterial>,setVisible:(visible:boolean)=>void,setBanded:(enabled:boolean)=>void,pickSample:(raycaster:import('three').Raycaster,activate?:boolean)=>(SpeedVolumeSurfaceSample|undefined),update:(index:number,preview?:boolean)=>void,getCenter:()=>import('three').Vector3,dispose:()=>void}} 단면 메시와 표시·조회·갱신 및 정리 함수
     */
    createCutFace(group: three.Group, axis: "vertical" | "horizontal", closeAt?: number, validGrid?: boolean, hatchMissing?: boolean): {
        mesh: three.Mesh<three.PlaneGeometry, three.MeshBasicMaterial>;
        setVisible: (visible: boolean) => void;
        setBanded: (enabled: boolean) => void;
        pickSample: (raycaster: three.Raycaster, activate?: boolean) => (SpeedVolumeSurfaceSample | undefined);
        update: (index: number, preview?: boolean) => void;
        getCenter: () => three.Vector3;
        dispose: () => void;
    };
    /**
     * 얇은 천부층을 입체 합성에서 읽을 수 있도록 유효 셀의 최상단 면을 만든다.
     * @param {boolean} stepped 단계색 범례 사용 여부
     * @param {number} [level] 등치면과 겹치지 않도록 최상단 색을 그릴 범위의 상한
     * @returns {import('three').Mesh<import('three').BufferGeometry,import('three').MeshBasicMaterial>} 반투명 최상단 면
     */
    createVsvTopSurface(stepped: boolean, level?: number): three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>;
    /**
     * 격자 등치면, 결측 외피 또는 최상단 면을 필터 범례로 그린다.
     * @param {{positions:Float32Array,indices:Uint32Array,values?:Float32Array,bandIndex?:number,capFaces?:Uint8Array}} surface 소유권을 전달할 격자 메시
     * @param {number} sign 저속·고속·외피 순번
     * @param {{stepped:boolean,level?:number}} [top] 최상단 면의 단계색 설정과 속도 상한
     * @param {{value:boolean}} [showBands] 유효 격자 외벽에서 단면과 공유할 단계색 적용 조건
     * @returns {import('three').Mesh<import('three').BufferGeometry,import('three').MeshBasicMaterial>} 로컬 좌표의 메시
     */
    createSurfaceMesh({ positions, indices, values, bandIndex, capFaces }: {
        positions: Float32Array;
        indices: Uint32Array;
        values?: Float32Array;
        bandIndex?: number;
        capFaces?: Uint8Array;
    }, sign: number, top?: {
        stepped: boolean;
        level?: number;
    }, showBands?: {
        value: boolean;
    }): three.Mesh<three.BufferGeometry, three.MeshBasicMaterial>;
    #private;
}

/**
 * Vsv의 실제 분포로 색상과 독립된 불투명도 표를 만든다. 결측과 원본 값은 변경하지 않는다.
 * 주요 속도 구간의 가시성을 유지하고 저속·고속 구간의 대비를 높인다. 빈도만으로 구조를 억제하지 않는다.
 * @param {SpeedVolumeGrid} grid 속도 격자
 * @returns {{texture:{value:import('three').DataTexture},range:{value:import('three').Vector2},emphasis:{value:boolean},gradientLighting:{value:boolean}}} 광학 밀도 표, 속도 범위와 음영 설정
 */
declare function createVsvVolumeTransfer(grid: SpeedVolumeGrid): {
    texture: {
        value: three.DataTexture;
    };
    range: {
        value: three.Vector2;
    };
    emphasis: {
        value: boolean;
    };
    gradientLighting: {
        value: boolean;
    };
};

/**
     * 기존 메시의 커서 발광 설정. 생략한 항목은 현재 설정 또는 기본값을 유지한다.
     */
    type SpeedCursorIndicatorOptions = {
        /**
         * 커서 표현 사용 여부
         */
        enabled?: boolean;
        /**
         * 표면 하이라이트 또는 기존 십자선
         */
        type?: "probe" | "crosshair";
        /**
         * 발광 색상
         */
        color?: string;
        /**
         * 기본 반경(CSS 픽셀)
         */
        radiusPx?: number;
        /**
         * 발광 강도(0~1)
         */
        intensity?: number;
        /**
         * 중심점 지름(CSS 픽셀)
         */
        coreSizePx?: number;
        /**
         * 링 선 두께(CSS 픽셀)
         */
        ringWidthPx?: number;
        /**
         * 기준 반경에 대한 링 반경 비율
         */
        ringRadiusScale?: number;
        /**
         * 표면 발광 반경 배율
         */
        glowRadiusScale?: number;
        /**
         * 표면 발광 강도 배율
         */
        glowIntensity?: number;
        /**
         * 기준 반경에 대한 잔광 반경 비율
         */
        trailRadiusScale?: number;
        /**
         * 전체 발광 강도에 대한 잔광 강도 배율
         */
        trailIntensity?: number;
        /**
         * 중심점 표시
         */
        core?: boolean;
        /**
         * 분할 링 표시
         */
        ring?: boolean;
        /**
         * 주변 표면 발광
         */
        glow?: boolean;
        /**
         * 이동 잔광
         */
        trail?: boolean;
        /**
         * 잔광 유지 시간(ms)
         */
        trailDuration?: number;
        /**
         * 현재 위치를 포함한 최대 표본 수(2~16)
         */
        trailSamples?: number;
        /**
         * 이동 기록 간격(ms)
         */
        trailInterval?: number;
        /**
         * 잔광 경로 길이 상한(CSS 픽셀)
         */
        trailLengthPx?: number;
        /**
         * 정지 후 한 차례 확산
         */
        pulse?: boolean;
        /**
         * 확산 시간(ms)
         */
        pulseDuration?: number;
        /**
         * 기본 링 반경에 대한 확산 반경 배율
         */
        pulseScale?: number;
        /**
         * 정지 판정 대기(ms)
         */
        idleDelay?: number;
        /**
         * 정지 상태의 완만한 밝기 변화
         */
        breathing?: boolean;
        /**
         * 밝기 변화 주기(ms)
         */
        breathingPeriod?: number;
        /**
         * 표면 발광의 밝기 변화 비율
         */
        breathingAmplitude?: number;
        /**
         * 이탈 시 소멸 시간(ms)
         */
        fadeDuration?: number;
    };

type SpeedCursorProbeSample = {
        /**
         * 메시 로컬 좌표 또는 단면 UV
         */
        position: three.Vector3;
        /**
         * 현재 표면에 펼친 좌표
         */
        coordinate: three.Vector2;
        /**
         * 기록 시 실제 조회점의 화면 좌표(CSS 픽셀)
         */
        screen: three.Vector2;
        /**
         * 조회 표면 법선
         */
        normal: three.Vector3;
        /**
         * 조회 삼각형 번호
         */
        faceIndex: number;
        /**
         * 기록 시각(초)
         */
        time: number;
        /**
         * 현재 조회점과 연결된 표면에 있는지 여부
         */
        valid: boolean;
    };

type SpeedVolumeComponent = {
        /**
         * 범례 구간 번호
         */
        bandIndex: number;
        /**
         * 구간 내 연결 성분 번호(1부터 시작)
         */
        id: number;
        /**
         * 격자 셀 부피 단위의 성분 부피
         */
        volume: number;
        /**
         * 보간된 깊이 격자 인덱스의 최솟값과 최댓값
         */
        depthRange: number[];
        /**
         * 마감면을 포함한 본체 삼각형 수
         */
        triangleCount: number;
    };

type SpeedModelVolumeView = {
        /**
         * 입체 소유 그룹
         */
        group: three.Group;
        /**
         * 중첩 단면 마스크
         */
        coverage?: ReturnType<USpeedModelGridVolume["createSectionCoverage"]>;
        /**
         * 유효 셀 경계 사용 여부
         */
        validGrid: boolean;
        /**
         * 절단면을 연속색 또는 속도 하한으로 닫는지 여부
         */
        frontClosure?: boolean;
        /**
         * 내부 대표색 합성 여부
         */
        volumeColors?: boolean;
        /**
         * 겉면의 실제 값 표시 여부
         */
        surfaceValues?: boolean;
        /**
         * 계산 상태
         */
        status: "loading" | "ready" | "empty" | "error";
        /**
         * 위도 단면 갱신
         */
        update?: (latitude: number, preview?: boolean) => void;
        /**
         * 두 표시 방식의 전체·수직·수평 절단 또는 그린 단면의 사선 절단
         */
        setCut?: (axis: string, index: number, preview?: boolean, plane?: {
            position: three.Vector3Like;
            normal: three.Vector3Like;
        }) => void;
        /**
         * 입체 불투명도 적용
         */
        setOpacity: (opacity: number) => void;
        /**
         * 같은 지표 깊이에서 입체 그룹의 렌더 순서 적용
         */
        setRenderOrder?: (order: number) => void;
        /**
         * 이상체 형상을 유지하며 단면 속도값 표시 여부 변경
         */
        setSectionValuesVisible?: (visible: boolean) => void;
        /**
         * 단면 불투명도(0~1) 보관. 속도값 표시가 꺼지면 설정한 숨김 정책을 적용하고 다시 켜면 마지막 요청값을 복원한다.
         */
        setSectionOpacity: (opacity: number) => void;
        /**
         * 같은 입체 형상에 단계색 또는 연속색 적용
         */
        setBanded: (enabled: boolean) => void;
        /**
         * 전체 볼륨·구간 입체의 범례 구간 표시 제어
         */
        setBandVisible?: (index: number, visible: boolean) => void;
        /**
         * 전체 볼륨·구간 입체의 구간 불투명도(0~1) 적용
         */
        setBandOpacity?: (index: number, opacity: number) => void;
        /**
         * 계산된 범례 구간의 연결 성분 목록
         */
        getComponents?: () => SpeedVolumeComponent[];
        /**
         * 선택한 연결 영역을 범례색으로 표시하고 주변 구간의 범례색 채도를 낮출지 설정. 번호를 생략하면 선택 해제
         */
        setHighlightedBand?: (index?: number, mutedContext?: boolean) => void;
        /**
         * 여러 선택 구간에 범례색·음영을 적용. ghostMix는 주변 청회색 혼합 비율(0~1), 음수는 혼합 해제
         */
        setHighlightedBands?: (indices?: number[], mutedContext?: boolean, ghostMix?: number) => void;
        /**
         * 관심 속도 구간의 겉면 음영 및 굴곡·윤곽 강조
         */
        setSurfaceLighting?: (enabled: boolean, detail?: "basic" | "cavity" | "rim" | "both") => void;
        /**
         * Vsv 연속 볼륨의 기울기 음영 적용
         */
        setGradientLighting?: (enabled: boolean) => void;
        /**
         * 지정한 연결 성분만 표시. 인수를 생략하면 해당 구간의 모든 성분 표시
         */
        setComponentFocus?: (bandIndex?: number, id?: number) => void;
        /**
         * 외곽선 대상으로 사용할 연결 영역의 현재 보이는 본체·마감면
         */
        getComponentObjects?: (bandIndex: number, id: number) => three.Mesh[];
        /**
         * 영역 본체·단면에 강조색 혼합(기본 12%). 대상 생략 또는 강도 0이면 원복
         */
        setComponentTint?: (bandIndex?: number, id?: number, strength?: number) => void;
        /**
         * 카메라 이동 중 표본 수 조절
         */
        setReducedSampling?: (reduced: boolean) => void;
        /**
         * Vsv 연속 볼륨의 불투명도 전달함수 전환
         */
        setVolumeTransfer?: (mode: "continuous" | "emphasis") => void;
        /**
         * Vsv 볼륨 또는 구간별 연결 성분의 전체 형상에 조회 단면을 중첩할지 여부
         */
        setSectionOverlay?: (enabled: boolean) => void;
        /**
         * 절단면의 월드 중심
         */
        getCenter: () => three.Vector3;
        /**
         * 사선 단면과 격자 교차 여부
         */
        intersectsGrid?: () => boolean;
        /**
         * 조회 좌표와 물리량
         */
        pick: (raycaster: three.Raycaster) => ({
            position: three.Vector3;
            longitude: number;
            latitude: number;
            depthMeters: number;
            value: number;
            kind: "section" | "surface" | "representative";
        } | undefined);
        /**
         * 안내선 숨김과 변경 여부. false이면 발광을 부드럽게 소멸한다.
         */
        clearCursor: (immediate?: boolean) => boolean;
        /**
         * 같은 재질에서 커서 표현 설정 변경
         */
        setCursorIndicator: (options: SpeedCursorIndicatorOptions) => void;
        /**
         * 자원 해제. 같은 필터의 기준값 변경만 Worker를 유지한다.
         */
        dispose: (keepWorker?: boolean) => void;
    };

type SpeedModelVolumeViewOptions = {
        /**
         * 입체를 연결할 원점·수직 배율 기준 그룹
         */
        parent: three.Object3D;
        /**
         * 입체 단면·값 범위 입체·전체 볼륨·구간별 입체 표시
         */
        mode?: "section" | "anomaly" | "volume" | "interval";
        /**
         * 전체 격자 또는 유효 셀 경계
         */
        boundary?: "grid" | "valid-cells";
        /**
         * 표시할 물리량. 생략하면 연결된 필터의 Vp·Vsv·ΔVs 설정을 사용한다.
         */
        quantity?: "Vp" | "Vsv" | "\u0394Vs";
        /**
         * 형상을 유지하며 단계색 적용 여부
         */
        banded?: boolean;
        /**
         * 이상체 추출 기준값
         */
        threshold?: number;
        /**
         * 구간별 입체를 나누는 실제 범례 경계값
         */
        bands?: number[];
        /**
         * 전체 볼륨·구간 입체의 초기 구간 표시 여부. 구간 입체는 선택한 구간부터 지연 생성한다.
         */
        bandVisibility?: boolean[];
        /**
         * 전체 볼륨·구간 입체의 범례 구간별 초기 불투명도(0~1). 생략한 구간은 1이다.
         */
        bandOpacity?: number[];
        /**
         * 구간 메시 추출 방식. 원본 격자와 조회 보간은 바꾸지 않는다.
         */
        extraction?: "tetrahedra" | "cubes";
        /**
         * 구간 입체를 공간적으로 이어진 성분별로 분리할지 여부
         */
        components?: boolean;
        /**
         * 관심 구간의 MC 표시 메시를 경계·부피 제한 안에서 평활화할지 여부
         */
        surfaceSmoothing?: boolean;
        /**
         * 이상체 형상을 유지하며 단면 속도값 표시 여부. 입체 단면은 해제해도 연속색으로 닫힌다.
         */
        sectionValuesVisible?: boolean;
        /**
         * 속도값 표시를 끌 때 절단면을 완전 투명하게 하고 단면 조회에서 제외할지 여부. 기본값은 기존 마감면을 유지한다.
         */
        hideSectionWhenValuesHidden?: boolean;
        /**
         * 속도값 표시를 켰을 때 적용하는 독립 불투명도(0~1). 표시를 끄면 숨김 정책에 따라 단면 알파 0 또는 전체 입체 불투명도를 적용한다.
         */
        sectionOpacity?: number;
        /**
         * Vsv 전체 볼륨의 불투명도 전달함수. 범례색과 원본 속도값은 유지한다.
         */
        volumeTransfer?: "continuous" | "emphasis";
        /**
         * Vsv 전체 볼륨이나 구간별 연결 성분의 전체 형상을 유지하며 내부 조회 단면을 이동한다.
         */
        sectionOverlay?: boolean;
        /**
         * 임의 방향 단면의 위치·법선·기울기
         */
        drawnCut?: {
            position: three.Vector3Like;
            normal: three.Vector3Like;
            angle: number;
        };
        /**
         * 입체 이름
         */
        name?: string;
        /**
         * 비동기 계산 상태 알림
         */
        onStateChange?: (state: {
            status: "loading" | "ready" | "empty" | "error";
            error?: Error;
        }) => void;
    };

/**
     * 깊이·위도·경도 순서로 저장한 정규 격자. 유효한 0과 결측(NaN)을 구별한다.
     */
    type SpeedVolumeGrid = {
        /**
         * 속도값
         */
        cells: Float32Array;
        /**
         * 경도·위도·높이의 시작 좌표
         */
        origins: number[];
        /**
         * 경도·위도·높이의 격자 간격
         */
        steps: number[];
        /**
         * 경도 표본 수
         */
        longitudeCount: number;
        /**
         * 위도 표본 수
         */
        latitudeCount: number;
        /**
         * 깊이 표본 수
         */
        depthCount: number;
    };

/**
     * 이상체 기준 속도와 양의 방향만 표시할지 여부
     */
    type SpeedAnomalyThreshold = {
        threshold: number;
        positiveOnly: boolean;
        vsvSectionContext?: {
            value: boolean;
        };
    };

/**
     * 격자 표본과 월드 교차점, 교차 객체 및 그 교차점의 안내선 표시 함수
     */
    type SpeedVolumeSurfaceSample = {
        x: number;
        y: number;
        z: number;
        value: number;
        position: three.Vector3;
        object?: three.Object3D;
        showGuide: () => void;
        top?: boolean;
    };

/**
     * 격자와 이상체 추출 기준입니다.
     */
    type SpeedVolumeTaskOptions = {
        grid: SpeedVolumeGrid;
        threshold?: number;
        positiveOnly?: boolean;
        bands?: number[];
        bandIndices?: number[];
        extraction?: "tetrahedra" | "cubes";
        components?: boolean;
        surfaceSmoothing?: boolean;
        smoothingSpacing?: number[];
    };

/**
     * 추출 결과와 해당 요청의 취소 함수입니다.
     */
    type SpeedVolumeTask = {
        promise: Promise<Array<SpeedModelSurface>>;
        cancel: () => void;
    };

export type { SpeedAnomalyThreshold, SpeedCursorIndicatorOptions, SpeedCursorProbeSample, SpeedModelVolumeView, SpeedModelVolumeViewOptions, SpeedVolumeComponent, SpeedVolumeGrid, SpeedVolumeSurfaceSample, SpeedVolumeTask, SpeedVolumeTaskOptions, USpeedModelGridVolume, createSpeedModelVolumeView, createVsvVolumeTransfer };
