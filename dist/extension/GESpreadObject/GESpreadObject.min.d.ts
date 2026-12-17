import { GeOnDT, UParticleEngine, UGroup, UParticle, UPlaneBufferGeometry } from "../../GeOnDT.modules.js";
import { ColorRepresentation, LineBasicMaterial, Object3D, Vector3, Points, Object3DEventMap, Mesh, ShaderMaterial } from "../../types/three/build/three.module.js";
import '../../types/extensions/Dum1HA8p.js';
import '../../types/extensions/zPpP5OYU.js';

declare class GELoader {
    static _version: string;
    static _compatibleVersion: any[];
    static extendTargets: any[];
    /**
     * 먼저 불러온 SDK의 준비 완료를 기다리고 실제 네임스페이스를 반환합니다.
     * 초기 로더 Promise의 완료값은 undefined일 수 있으므로 기다린 값을 SDK로 쓰지 않습니다.
     * 확장 내부에서 호출하며 사용자는 별도의 등록·Three 로딩을 수행하지 않습니다.
     * SDK 자체는 thenable이므로 객체로 감싸 반환하여 Promise의 재동화를 피합니다.
     * @returns {Promise<{sdk: typeof import('@union3d/app/GeOnDT').GeOnDT}>} 준비된 SDK를 가진 객체입니다.
     */
    static ready(): Promise<{
        sdk: typeof GeOnDT;
    }>;
    static get version(): string;
    /** @returns {string | Array<number>} 기본 표기 문자열 또는 기존 확장이 재정의한 버전 배열입니다. */
    static get compatibleVersion(): string | Array<number>;
    static checkVersion(GeonDT: any): boolean;
    static getModuleList(): any[];
    static applyAddon(GeonDT: any): any;
}

declare class GESpreadObject extends GELoader {
    static name: string;
    static version: string;
    static compatibleVersion: number[];
    static extendTargets: string[];
    /**
     * SDK의 동일 생성자에 기존 확장 메서드를 연결합니다. 다시 호출해도 별도 엔진 사본을 만들지 않습니다.
     * @param {typeof import('@union3d/app/GeOnDT').GeOnDT} GeonDT 준비된 SDK입니다.
     * @returns {ReturnType<typeof import('../GELoader/GELoader.js').GELoader.applyAddon>} 연결한 모듈 또는 호환 실패 false입니다.
     */
    static applyAddon(GeonDT: typeof GeOnDT): ReturnType<typeof GELoader.applyAddon>;
    get version(): string;
    get compatibleVersion(): string;
    /**
     * 확산객체에 오염확산 addon 기능을 사용 할수 있도록 확장 기능을 추가하는 함수
     * @param {import('@union3d/effect/UParticleEngine').UParticleEngine} particleEngine 대상 UParticleEngine 객체
     * @param {object} options UParticleEngine 객체 생성시 사용하는 속성 객체
     * @param {Array<unknown>} options.data grid 타입 생성시 사용되는 데이터 정보 (ex: 오염확산 - 오염도 정보 배열)
     * @param {boolean} options.showArrowHelper 데이터 기반으로 생성된 방향 객체에 대한 가시화 여부
     * @param {import('three').ColorRepresentation} options.arrowHelperColor 데이터 기반으로 생성된 방향 객체에 색상
     * @param {number} options.arrowLength 데이터 기반으로 생성된 방향 객체에 길이
     * @param {number} options.gridMeshOpacity grid Mesh의 투명도 수치
     * @param {number} options.gridMeshMaxHeight grid Mesh의 최대 제한 값
     * @param {number} options.gridMeshRatio grid Mesh의 수치에 대한 축척 비율 (1 : gridMeshRatio)
     * @param {number} [options.gridMeshLogConstant=1000] 오염도 수치를 지수로 변환시 사용된 상수 계수
     * @param {import('three').ColorRepresentation} [options.gridMeshSelectColor=0xffff00] grid Mesh picking 시 색상
     * @param {boolean} options.showGridBox 데이터 기반으로 생성된 각 격자의 수치를 Box로 표현한 객체의 가시화 여부
     * @param {boolean} options.showGridMesh 데이터 기반으로 생성된 각 격자의 수치를 Mesh로 표현한 객체의 가시화 여부
     * @returns {import('@union3d/effect/UParticleEngine').UParticleEngine} 확장기능이 추가된 UParticleEngine 객체
     */
    setGESpreadObject(particleEngine: UParticleEngine, options: {
        data: Array<unknown>;
        showArrowHelper: boolean;
        arrowHelperColor: ColorRepresentation;
        arrowLength: number;
        gridMeshOpacity: number;
        gridMeshMaxHeight: number;
        gridMeshRatio: number;
        gridMeshLogConstant?: number | undefined;
        gridMeshSelectColor?: ColorRepresentation | undefined;
        showGridBox: boolean;
        showGridMesh: boolean;
    }): UParticleEngine;
    _helperGroup: any;
    _showGridHelper: boolean | undefined;
    _showArrowHelper: boolean | undefined;
    _gridColor: ColorRepresentation | undefined;
    _lineBasicMaterial: LineBasicMaterial | undefined;
    _showGridMesh: boolean | undefined;
    _gridMeshOpacity: number | undefined;
    _gridMeshMaxHeight: any;
    _gridMeshRatio: any;
    _gridMeshLogConstant: any;
    _gridMeshSelectColor: ColorRepresentation | undefined;
    morphAnimationIds: {} | undefined;
    /**
     * 클릭된 면과 가장 가까운 grid data의 value를 찾고,
     * 해당 점을 공통으로 포함하는 face들과 해당 좌표의 데이터 정보를 반환하는 함수
     * @param {import('three').Object3D} gridMesh - 그리드 메시
     * @param {import('three').Vector3} clickPoint - 클릭 지점 (월드 좌표)
     * @returns {object} - 결과 객체 (가장 가까운 점, 해당 점의 값, 공유하는 면들의 인덱스 배열)
     */
    findNearestGridPointAndFaces(gridMesh: Object3D, clickPoint: Vector3): object;
    /**
     * Grid Mesh에 해당하는 좌표의 수치 값의 정보 및 해당 영역객체를 가시화 하는 함수
     * @param {WorldPosition} x 3D world의 좌표 x
     * @param {WorldPosition} y 3D world의 좌표 y
     * @param [createMesh = true] 해당영역 객체 생성 여부
     * @returns {object} 좌표에 해당하는 수치 및 데이터 정보 반환
     */
    getGridMeshDataAtPosition(x: WorldPosition, y: WorldPosition, createMesh?: boolean | undefined): object;
    _highlightedFaces: any;
    /**
     * grid Mesh 클릭 및 정보 조회시 생성된 객체를 담고 있는 그룹을 반환 하는 함수
     * @returns {import('@union3d/core/UGroup').UGroup} 정보조회시 생성된 객체를 담고 있는 그룹
     */
    getHighlightedFaces(): UGroup;
    /**
     * 입력 받은 idx 번호의 정보 조회시 생성된 객체 반환 하는 함수
     * @param {number} idx 해당 grid Data의 idx 번호
     * @returns {import('three').Object3D} 정보조회시 생성된 객체
     */
    getHighlightedFacesAtIndex(idx?: number): Object3D;
    /**
     * 전체 하이라이트 매쉬 제거
     */
    removeAllGridMeshHighlight(): void;
    /**
     * grid Mesh 클릭 및 정보 조회시 영역객체 제거
     * @param {number} idx 제거 대상 idx 번호
     */
    removeGridMeshHighlight(idx?: number): void;
    /**
     * 하이라이트 객체 가시화 설정 함수
     * @param {boolean} visible 가시화 여부
     */
    setVisibleHighlightedFaces(visible: boolean): void;
    /**
     * grid helper 가시화 여부
     * @param {boolean} val 가시화 여부
     */
    showGridHelper(val: boolean): void;
    /**
     * grid helper 객체 그룹 반환
     * @returns {import('@union3d/core/UGroup').UGroup} grid helper 그룹
     */
    getGridHelper(): UGroup;
    /**
     * Grid 데이터만으로 방향 ArrowHelper를 생성하는 함수
     * Particle 객체 생성 여부와 관계없이 options.data를 직접 사용한다.
     * @param {object} options 생성 옵션
     * @param {string} options.name 생성 대상 이름
     * @param {Array<unknown>} options.data Grid 데이터 목록
     * @param {import('three').ColorRepresentation} [options.arrowHelperColor=0xffffff] Arrow 색상
     * @param {number} [options.arrowLength=10] Arrow 길이
     * @param {number} [options.arrowHelperOpacity=1] Arrow 투명도
     * @param {boolean} [options.visible=true] 생성 후 가시화 여부
     * @returns {import('@union3d/core/UGroup').UGroup[]} 데이터 index별 생성된 ArrowHelper 그룹
     */
    createGridArrowHelper(options: {
        name: string;
        data: Array<unknown>;
        arrowHelperColor?: ColorRepresentation | undefined;
        arrowLength?: number | undefined;
        arrowHelperOpacity?: number | undefined;
        visible?: boolean | undefined;
    }): UGroup[];
    /**
     * createGridArrowHelper(options)로 생성된 방향 객체 제거
     * @param {string} name 생성시에 지정한 이름
     */
    removeGridArrowHelper(name: string): boolean;
    /**
     * 데이터 방향 객체를 생성하는 함수
     * initializeGrid에서는 ArrowHelper를 생성하지 않고 필요 시점에 개별 생성한다.
     * @param {string} [name] 대상 UParticleEngine 객체 이름
     * @param {number} [idx] 대상 UParticleEngine 객체 번호
     * @returns {import('@union3d/core/UGroup').UGroup|import('@union3d/core/UGroup').UGroup[]|undefined} 생성된 ArrowHelper 그룹
     */
    createArrowHelper(name?: string, idx?: number): UGroup | UGroup[] | undefined;
    /**
     * 데이터 방향 객체를 제거하는 함수
     * @param {string} [name] 대상 UParticleEngine 객체 이름
     * @param {number} [idx] 대상 UParticleEngine 객체 번호
     */
    removeArrowHelper(name?: string, idx?: number): boolean | undefined;
    /**
     * 데이터 방향 가시화 여부
     * 생성되지 않은 경우 val=true 시점에 lazy 생성
     * @param {boolean} val 가시화 여부
     * @param {string} [name] 대상 UParticleEngine 객체 이름
     * @param {number} [idx] 대상 UParticleEngine 객체 번호
     */
    showArrowHelper(val: boolean, name?: string, idx?: number): void;
    /**
     * grid Box 객체를 생성하는 함수
     * initializeGrid에서는 GridBox를 생성하지 않고 필요 시점에 개별 생성한다.
     * @param {string} options 대상 속정 정보
     * @returns {import('@union3d/core/UGroup').UGroup|import('@union3d/core/UGroup').UGroup[]|undefined} 생성된 GridBox 그룹
     */
    createGridBox(options: string): UGroup | UGroup[] | undefined;
    /**
     * grid Box 객체를 제거하는 함수
     * @param {string} [name] 대상 UParticleEngine 객체 이름
     * @param {number} [idx] 대상 UParticleEngine 객체 번호
     */
    removeGridBox(name?: string, idx?: number): boolean | undefined;
    _showGridBox: boolean | undefined;
    /**
     * grid type 시 data의 값을 box 형태 형상 출력
     * 생성되지 않은 경우 val=true 시점에 lazy 생성
     * @param {boolean} val 가시화 여부
     * @param {string} name 대상 이름
     * @param {number} idx 대상 번호
     */
    showGridBox(val: boolean, name: string, idx: number): void;
    getGridMesh(name: any): void;
    /**
     * grid type 시 data의 값을 mesh 형태 형상 출력
     * @param {boolean} val 가시화 여부
     * @param {string} name 대상 이름
     * @param {number} idx 대상 번호
     */
    showGridMesh(val: boolean, name: string, idx: number): void;
    setStartMorph(name: any, duration?: number, startHeight?: number, endHeight?: number): void;
    setStopMorph(): void;
    setResetMorph(name: any): void;
    setMorphRange(name: any, startHeight: any, endHeight: any): void;
    setGridMeshLogConstant(val: any): void;
    getGridMeshLogConstant(): any;
    /**
     * 데이터 방향 가시화 여부 ( data 목록의 index를 입력받아 해당 순서에 data arrow 가시화 )
     * @param {boolean} val 가시화 여부
     * @param {number} idx 가시화 대상 idx
     */
    showArrowHelperAtIndex(val: boolean, idx: number): void;
    /**
     * Particle Grid data 값으로 생성된 box 가시화 여부 ( grid type 의 경우 생성 )
     * @param {boolean} val 가시화 여부
     * @param {number} idx 가시화 대상 idx
     */
    showGridBoxAtIndex(val: boolean, idx: number): void;
    /**
     * grid helper 투명도 변경하는 함수
     * @param {number} opacity 그리드 격자 투명도
     */
    setGridMeshOpacity(opacity: number): void;
    setGridMeshMaxHeight(value: any): void;
    setGridMeshRatio(ratio: any): void;
    /**
     * grid helper color 변경하는 함수
     * @param {import('three').ColorRepresentation} color 그리드 격자 색상
     */
    setGridHelperColor(color: ColorRepresentation): void;
    /**
     * grid helper 투명도 변경하는 함수
     * @param {number} opacity 그리드 격자 투명도
     */
    setGridHelperOpacity(opacity: number): void;
    _gridOpacity: number | undefined;
    /**
     * 데이터 방향 색상 설정 함수
     * @param {import('three').ColorRepresentation} color 색상
     */
    setArrowHelperColor(color: ColorRepresentation): void;
    _arrowHelperColor: ColorRepresentation | undefined;
    /**
     * 데이터 방향 객체 길이 설정 함수
     * @param {number} length 길이
     */
    setArrowHelperLength(length: number): void;
    _arrowLength: number | undefined;
    /**
     * 데이터 방향 투명도 설정 함수
     * @param {number} opacity 투명도
     */
    setArrowHelperOpacity(opacity: number): void;
    _arrowHelperOpacity: number | undefined;
    /**
     * 오염도 정보를 기반으로 설정한 시간대의 형상을 출력하는 함수
     * @param {number} time 설정 시간
     * @param {string} name 대상 UParticleEngine 객체 이름
     * @param {number} idx 대상 idx 번호, 이름을 입력하지 않거나 이름으로 검색시 대상을 찾지 못할 경우 해당 속성값 사용
     */
    setTime(time: number, name: string, idx: number): void;
    /**
     * grid type particle 객체의 초기 값, grid value에 적용하는 함수 <br>
     * UParticleEngine.setValues(parameters) 를 통해서 설정된 값으로 생성
     * @param {Array<unknown>} data 오염도 정보를 담고 있는 배열
     * @param {Array<unknown>} extents 영역에 대한 정보를 담고 있는 배열
     * @param {Array<unknown>} gridValues 각 데이터의 오염도 수치에 대한 정보를 담고 있는 객체
     * @param {Array<unknown>} spreadInfo 각 데이터의 오염도 수치를 기반으로 정규화 결과를 담고 있는 객체
     * @returns {import('@union3d/effect/UParticleEngine').UParticleEngine} 오염도 데이터를 기반으로 생성된 UParticleEngine 객체
     */
    initializeGrid(data: Array<unknown>, extents: Array<unknown>, gridValues: Array<unknown>, spreadInfo: Array<unknown>): UParticleEngine;
    positionStyle: 4 | undefined;
    gridMode: 1 | undefined;
    _data: unknown[] | undefined;
    _extents: unknown[] | undefined;
    _spreadInfo: unknown[] | undefined;
    _gridPosition: any[] | undefined;
    time: number | undefined;
    timeIndex: number | undefined;
    speed: any;
    particleMesh: Points<any, any, Object3DEventMap> | undefined;
    /**
     * particle 객체를 생성하는 함수 ( grid type에 해당 ) <br>
     * UParticleEngine.setValues(parameters) 를 통해서 설정된 값으로 생성
     * @param {WorldPosition} pos 초기 위치
     * @param {string} key 격자 위치에 Index Key 값
     * @param {object} data 오염도 정보를 담은 객체
     * @param {boolean} isRecycle 재사용 여부
     * @param {boolean} idx 원래의 idx 번호
     * @returns {import('@union3d/effect/UParticle').UParticle} 점에 해당하는 UParticle 객체
     */
    createGridParticle(pos: WorldPosition, key: string, data: object, isRecycle: boolean | undefined, idx: boolean): UParticle;
    /**
     * Grid Type particle 객체 update 함수
     * @param dt clock의 delta
     */
    updateGrid(dt: any): void;
    _recycleIndices: any[] | undefined;
    /**
     * Grid 데이터 기반 ArrowHelper 그룹 생성
     * @param {number} [idx] 생성할 데이터 index. 미입력 시 전체 생성
     * @returns {import('@union3d/core/UGroup').UGroup|undefined} ArrowHelper root group
     */
    createParticleArrowHelperGroup(idx?: number): UGroup | undefined;
    /**
     * ArrowHelper 그룹 제거
     */
    removeParticleArrowHelperGroup(): void;
    _arrowGroup: any;
    /**
     * Grid 데이터 기반 Box 그룹 생성
     * @param {number} [idx] 생성할 데이터 index. 미입력 시 전체 생성
     * @returns {import('@union3d/core/UGroup').UGroup|undefined} GridBox root group
     */
    createParticleGridBoxGroup(idx?: number): UGroup | undefined;
    /**
     * GridBox 그룹 제거
     */
    removeParticleGridBoxGroup(): void;
    _boxGroup: any;
    /**
     * 데이터 방향 가시화 여부 ( grid type 의 경우 생성 )
     * @param {boolean} val 가시화 여부
     */
    showParticleArrowHelper(val: boolean): void;
    /**
     * grid Box 가시화 여부 ( grid type 의 경우 생성 )
     * @param {boolean} val 가시화 여부
     */
    showParticleGridBox(val: boolean): void;
    /**
     * Particle Grid data 값으로 생성된 box 가시화 여부 ( grid type 의 경우 생성 )
     * @param {boolean} val 가시화 여부
     * @param {number} idx 가시화 대상 idx
     */
    showParticleGridBoxAtIndex(val: boolean, idx: number): void;
    /**
     * 데이터 방향 객체 가시화 여부 ( grid type 의 경우 생성 )
     * @param {boolean} val 가시화 여부
     * @param {number} idx 가시화 대상 idx
     */
    showParticleArrowHelperAtIndex(val: boolean, idx: number): void;
    /**
     * 해당 Index의 데이터 가시화 여부 ( grid type의 확산모드 시 동작 -> type : 'grid', gridMode : 'spread' )
     * @param {boolean} val 가시화 여부
     * @param {number} idx 가시화 대상 idx
     */
    showGridParticleAtIndex(val: boolean, idx: number): void;
    /**
     * 데이터 방향 객체 색상 설정 함수
     * @param {import('three').ColorRepresentation} color 색상
     */
    setParticleArrowHelperColor(color: ColorRepresentation): void;
    /**
     * 데이터 방향 객체 투명도 설정 함수
     * @param {number} opacity 투명도
     */
    setParticleArrowHelperOpacity(opacity: number): void;
    /**
     * 데이터 방향 길이를 변경하는 함수
     * @param {number} length 데이터 방향 객체의 길이
     */
    setParticleArrowHelperLength(length: number): void;
    /**
     * grid Helper 그룹를 생성하는 함수
     */
    createGridHelper(option: any): void;
    /**
     * grid Helper 그룹를 삭제하는 함수
     */
    removeGridHelper(): void;
    createGridMesh(options: any): (Mesh<UPlaneBufferGeometry, ShaderMaterial, Object3DEventMap> | undefined)[];
    /**
     * gridMesh 제거함수 생성시 작성한 name으로 대상 지정하여 제거
     * @param {string} name 제거 대상 이름
     */
    removeGridMesh(name: string): void;
    /**
     * grid mesh 좌표 조회시에 해당 영역에 해당하는 cylinder 및 좌표 위치에 sphere 객체 생성 함수
     * @param {import('three').Object3D} mesh grid Mesh 객체
     * @param {object} info AnalyParticle.getGridMeshDataAtPosition() 결과로 나온 정보 객체
     * @param {WorldPosition} clickPosition 정보 조회 위치 좌표
     * @param {object} opt cylinder, sphere 객체 생성 옵셥 정보
     * @returns {import('@union3d/core/UGroup').UGroup} AnalyParticle._rangeHelperGroup 영역 객체를 담고 있는 그룹
     */
    createRangeHelper(mesh: Object3D, info: object, clickPosition: WorldPosition, opt?: object): UGroup;
    /**
     * 영역 객체 가시화 설정 함수
     * @param {boolean} visible 가시화 여부
     */
    setVisibleRangeHelper(visible: boolean): void;
    /**
     * 영역 객체 제거 함수
     */
    removeRangeHelper(): void;
    /**
     * 영역 객체 반환 함수
     * @returns {import('@union3d/core/UGroup').UGroup} 영역 객체를 담고 있는 그룹 객체
     */
    getRangeHelperGroup(): UGroup;
}

export { GESpreadObject };

export type { GELoader };
export type {UTimelineAxisVo, UTimelineStateVo} from "../../types/extensions/zPpP5OYU.js";
export type * from "../../types/extensions/zPpP5OYU.js";
export type {UA3FCacheBudgetOptionsVo, UA3FCacheBudgetStatusVo, UA3FFieldVo, UA3FFlowOptionsVo, UA3FFrameCacheOptionsVo, UA3FFrameVo, UA3FHeightDisplayVo, UA3FHeightPolicyVo, UA3FMetadataLoader, UA3FMetadataVo, UA3FNodeVo, UA3FParticleFlowOptionsVo, UA3FSpatialOptionsVo, UA3FSpatialSelectionVo, UA3FSpatialViewVo, UA3FTaskManager, UA3FTimelineOptionsVo, UA3FTimelineStateVo, UA3FVectorFieldVo} from "../../types/extensions/Dum1HA8p.js";
export type * from "../../types/extensions/Dum1HA8p.js";
