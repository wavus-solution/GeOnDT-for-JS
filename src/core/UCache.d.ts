// 참조용 타입 선언입니다. 실행 시에는 dist/GeOnDT.modules.js에서 import하십시오.
import * as three from "../../dist/types/three/build/three.module.js";
import { BufferGeometry, MeshPhongMaterial, Material, Color, ColorRepresentation, Sphere, Object3D, Vector2, Raycaster, Vector3, Mesh, Quaternion, Frustum, EventDispatcher, Euler, DataTexture, GLBufferAttribute, InstancedBufferAttribute, WebGLRenderTarget, MeshDepthMaterial, ShaderMaterial, Matrix4, Loader, Group, Scene, LineSegments, Points, MeshLambertMaterial } from "../../dist/types/three/build/three.module.js";
import * as three_examples_jsm_lines_LineSegments2_js from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import { LineSegments2 } from "../../dist/types/three/examples/jsm/lines/LineSegments2.js";
import GUI from "../../dist/types/three/examples/jsm/libs/lil-gui.module.min.js";
import * as three_examples_jsm_math_ConvexHull_js from "../../dist/types/three/examples/jsm/math/ConvexHull.js";
import * as three_examples_jsm_lines_LineSegmentsGeometry_js from "../../dist/types/three/examples/jsm/lines/LineSegmentsGeometry.js";
import type { UDrawArg } from "./UDrawArg.js";

/**
 * 데이터 `캐시`를 저장하는 객체
 * @summary 데이터 `캐시`를 저장하는 객체
 *
 * @example
 * const cache = new UCache();
 *
 * @ignore
 */
declare class UCache {
    /**
     * 문자열 키 캐시를 만들고, spatialIndex를 지정한 경우 공간 검색도 준비합니다.
     * getBounds는 항목이나 캐시를 변경하지 않는 동기 함수여야 합니다.
     *
     * @param {UCacheCO} [opt={}] 선택적 공간 검색 설정
     * @throws {TypeError} spatialIndex가 객체가 아니거나 getBounds가 함수가 아닐 때 발생합니다.
     */
    constructor(opt?: UCacheCO);
    /**
     * 항목 추가·교체·제거 세대입니다. 내부 소비자는 이 값으로 목록 재열거를 생략합니다.
     * 저장된 객체 내부의 변경은 포함하지 않으므로 그 객체의 값은 조회 시 직접 읽어야 합니다.
     *
     * @type {number}
     *
     * @ignore
     */
    _revision: number;
    /** @type {boolean} */
    _enabled: boolean;
    /** @type {Record<string, any>} */
    _items: Record<string, any>;
    /**
     * 캐시에 key로 저장된 아이템이 있는지 확인하는 메서드
     * @param {string} key 캐시 key
     * @returns {boolean} 아이템 존재 여부
     */
    has(key: string): boolean;
    /**
     * tile key와 title을 조합해 캐시 key를 생성하는 메서드
     * @param {{getKey: () => string}} tile key를 생성할 tile 객체
     * @param {string} [title] key에 추가할 title
     * @returns {string} 생성된 캐시 key
     */
    createKeyByTile(tile: {
        getKey: () => string;
    }, title?: string): string;
    /**
     * x, y, level과 title을 조합해 캐시 key를 생성하는 메서드
     * @param {number|string} x x 좌표 또는 인덱스
     * @param {number|string} y y 좌표 또는 인덱스
     * @param {number|string} level 레벨
     * @param {string} [title] key에 추가할 title
     * @returns {string} 생성된 캐시 key
     */
    createKey(x: number | string, y: number | string, level: number | string, title?: string): string;
    /**
     * 캐시 key를 '_' 기준으로 분리하는 메서드
     * @param {string} key 캐시 key
     * @returns {Array<string>} 분리된 key 조각 목록
     */
    decodeKey(key: string): Array<string>;
    /**
     * 캐시 key 목록을 반환하는 메서드
     * @returns {Array<string>} 캐시 key 목록
     */
    getKeys(): Array<string>;
    /**
     * key의 타일 영역이 지정 위치와 제한 거리 안에 포함되는지 확인하는 메서드
     * @param {string} key 캐시 key
     * @param {import('three').Vector3} position 비교할 위치
     * @param {number | undefined} limit 제한 거리
     * @param {import('@UDrawArg').UDrawArg} drawArg drawarg
     * @param {number} [maxHeight=9999] 타일 영역의 최대 높이
     * @returns {boolean} 제한 거리 포함 여부
     */
    containByPosition(key: string, position: three.Vector3, limit: number | undefined, drawArg: UDrawArg, maxHeight?: number): boolean;
    /**
     * 키에 항목을 저장하고, 공간 검색을 설정한 경우 경계도 함께 등록합니다.
     * 같은 객체의 경계가 바뀌면 같은 키로 다시 호출하여 공간 등록을 갱신하십시오.
     * 경계 추출·검증에 실패하면 이 호출은 기존 값과 공간 등록을 변경하지 않습니다.
     *
     * @param {string} key 캐시 key
     * @param {any} item 저장할 아이템
     * @throws {RangeError} getBounds가 null 또는 유효한 XY 경계를 반환하지 않을 때 발생합니다.
     */
    add(key: string, item: any): void;
    /**
     * 캐시에 저장된 아이템을 반환하는 메서드
     * @param {string} key 캐시 key
     * @returns {any | undefined} 저장된 아이템
     */
    get(key: string): any | undefined;
    /**
     * 지정한 XY 범위와 겹치는 현재 저장 항목을 반환합니다.
     * 경계는 getBounds와 같은 좌표계를 사용하며, 접하는 경계도 검색에 포함합니다.
     * 비활성 캐시는 빈 배열을 반환하고, 서로 다른 키의 같은 값은 각각 포함합니다.
     *
     * @param {UCacheBounds} bounds 유한한 최소·최대 XY 검색 경계
     * @returns {Array<unknown>} 검색된 항목의 새 배열이며 순서는 보장하지 않습니다.
     * @throws {Error} 생성 시 spatialIndex를 설정하지 않았을 때 발생합니다.
     * @throws {RangeError} 경계가 유한하지 않거나 최소가 최대를 넘을 때 발생합니다.
     */
    search(bounds: UCacheBounds): Array<unknown>;
    /**
     * 캐시에 저장된 아이템 목록을 반환하는 메서드
     * @returns {Array<any>} 저장된 아이템 목록
     */
    items(): Array<any>;
    /**
     * 캐시 key 목록을 반환하는 메서드
     * @returns {Array<string>} 캐시 key 목록
     */
    keys(): Array<string>;
    /**
     * 키에 해당하는 항목과 선택적 공간 등록을 함께 제거합니다.
     *
     * @param {string} key 삭제할 캐시 key
     */
    remove(key: string): void;
    /**
     * 키 저장소와 선택적 공간 인덱스를 모두 비웁니다.
     */
    clear(): void;
    /**
     * 정리 콜백을 실행한 뒤 해당 키의 현재 항목과 공간 등록을 제거합니다.
     * 콜백이 실패하면 이 메서드의 후속 삭제를 진행하지 않고 예외를 전달합니다.
     *
     * @param {any} self 콜백 실행 시 this로 사용할 객체
     * @param {string} key 삭제할 캐시 key
     * @param {Function} [func] 삭제할 항목을 하나만 전달받아 제거 전에 실행할 콜백
     */
    delete(self: any, key: string, func?: Function): void;
    /**
     * 저장 항목마다 정리 콜백과 삭제를 수행한 뒤 키 저장소와 공간 인덱스를 비웁니다.
     * 콜백이 실패하면 이후 항목의 삭제와 마지막 전체 초기화를 진행하지 않습니다.
     *
     * @param {any} self 콜백 실행 시 this로 사용할 객체
     * @param {Function} [func] 각 삭제 항목을 하나씩 전달받아 제거 전에 실행할 콜백
     */
    deleteAll(self: any, func?: Function): void;
    #private;
}

/**
     * 같은 좌표계로 등록·검색하는 2차원 축 정렬 경계입니다.
     * 네 좌표는 유한하며 각 축의 최솟값은 최댓값 이하여야 합니다.
     */
    type UCacheBounds = {
        /**
         * 최소 X
         */
        minX: number;
        /**
         * 최소 Y
         */
        minY: number;
        /**
         * 최대 X
         */
        maxX: number;
        /**
         * 최대 Y
         */
        maxY: number;
    };

/**
     * 캐시 항목에서 공간 검색에 사용할 경계를 추출합니다.
     * 항목이나 캐시를 변경하지 않는 동기 함수를 지정하십시오.
     */
    type UCacheBoundsReader = (item: unknown, key: string) => UCacheBounds | null;

/**
     * 공간 검색을 활성화할 때 필요한 설정입니다.
     */
    type UCacheSpatialIndexOptions = {
        /**
         * 항목의 경계를 반환하는 순수 동기 함수
         */
        getBounds: UCacheBoundsReader;
    };

/**
     * 키 저장에 공간 검색을 추가하는 선택 설정입니다.
     */
    type UCacheCO = {
        /**
         * 생략하면 공간 인덱스를 만들지 않는 선택 설정
         */
        spatialIndex?: UCacheSpatialIndexOptions;
    };

/**
     * 복사한 경계와 키를 등록 당시의 값에 연결하는 내부 정보입니다.
     */
    type UCacheSpatialEntry = {
        /**
         * 등록 당시의 최소 X
         */
        minX: number;
        /**
         * 등록 당시의 최소 Y
         */
        minY: number;
        /**
         * 등록 당시의 최대 X
         */
        maxX: number;
        /**
         * 등록 당시의 최대 Y
         */
        maxY: number;
        /**
         * 등록한 캐시 키
         */
        key: string;
        /**
         * 등록 당시의 값
         */
        item: unknown;
    };

export type { UCache, UCacheBounds, UCacheBoundsReader, UCacheCO, UCacheSpatialEntry, UCacheSpatialIndexOptions };
