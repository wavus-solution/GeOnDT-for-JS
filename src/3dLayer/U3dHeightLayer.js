// @ts-check
import {U3dLayer} from '@U3dLayer';
import {defined} from '@util/defined';
import {UHeightUtil} from '@union3d/core/height/UHeightUtil';
import {TERRAIN_NORMAL_UPDATER} from '@union3d/core/height/UTerrainNormalUpdater';
import {UHeightEditOrderManager} from '@union3d/core/height/UHeightEditOrderManager';
import {UDEF} from '@union3d/core/UDEF';
import {U3dPOI} from '@union3d/geometry/U3dPOI';
import {U3dEvent} from '@union3d/event/U3dEvent';
import {UPlaneBufferGeometry} from '@union3d/geometry/UPlaneBufferGeometry';
import {UMathEngine} from "@UMathEngine";
import {UCache} from "@union3d/core/UCache";
import {INTERNAL} from '@union3d/3dLayer/U3dHeightLayer.internal';

/** @type {WeakMap<import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry, {manager: import('@union3d/core/height/UHeightEditOrderManager').UHeightEditOrderManager, revision: object}>} */
const FULL_EDIT_REVISIONS = new WeakMap();

/**
 * 실제 타일 객체에 귀속된 공동 고도 격자를 보관합니다.
 *
 * @type {WeakMap<import('@U3dQuadTile').U3dQuadTile, import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry>}
 *
 * @ignore
 */
const terrainByTile = new WeakMap();

/**
 * 같은 격자가 서로 다른 타일 소유권으로 재등록되지 않도록 기록합니다.
 *
 * @type {WeakSet<import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry>}
 *
 * @ignore
 */
const ownedTerrains = new WeakSet();

/**
 * ~extends import('@U3dLayer').U3dLayer <br>
 *
 * 타일 고도 적용과 부모 타일 대체 처리를 제공하는 기반 레이어입니다. <br>
 * 표본 복원·병합과 커스텀 편집 후 공간 경계를 확정하여 하위 고도 레이어의 타일 메시에 연결합니다. <br>
 * 같은 실제 타일의 격자를 공동 사용하고 최종 격자 반환은 타일의 종료 정리에 맡깁니다.
 *
 * @group 3dLayer
 * @extends {U3dLayer}
 */
class U3dHeightLayer extends U3dLayer {
    /** @type {WeakMap<import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry, U3dHeightEditAppliedState>} */
    #editAppliedStates = new WeakMap();

    /**
     * 부모 타일의 고도를 대신 사용할 타일 레벨 번호 목록이며, 하위 클래스가 이 목록으로 대체 여부를 판단합니다.
     *
     * @type {Array<number>}
     */
    _burnLevels;

    /**
     * 고도 헤더가 없을 때 원본 고도 표본에 곱하는 배율입니다.
     *
     * @type {number}
     */
    _dataScale;

    /**
     * 고도 헤더가 없을 때 배율을 적용한 고도 표본에 더하는 값입니다.
     *
     * @type {number}
     */
    _dataOffset;

    /**
     * 이 레이어가 처리하는 고도 자료 형식의 주 버전입니다.
     *
     * @type {number}
     */
    _majorVersion;

    /**
     * 이 레이어가 처리하는 고도 자료 형식의 부 버전입니다.
     *
     * @type {number}
     */
    _minorVersion;

    /**
     * 입력 고도 표본 배열의 가로 표본 수이며, 하위 클래스가 고도를 적용하기 전에 설정합니다.
     *
     * @type {number | undefined}
     */
    _width;
    /**
     * @type {number | undefined}
     *
     * @ignore
     */ _height;
    /**
     * 타일 경계의 틈을 가리는 스커트(skirt) 정점을 지형 평면에 포함할지 여부입니다.
     *
     * @type {boolean | undefined}
     */
    _skirt;

    /**
     * 지형 평면을 만들 때 사용하는 한 변의 정점 분할 기준값이며, 스커트를 사용하지 않으면 2를 뺀 값이 분할 수가 됩니다.
     *
     * @type {number | undefined}
     */
    _segVertex;

    /**
     * 스커트 가장자리 정점에 채우는 기본 고도입니다.
     *
     * @type {number | undefined}
     */
    _defaultHeight;

    /**
     * 타일 메시의 Z축에 적용하는 지형 높이 배율입니다.
     *
     * @type {number}
     */
    _heightScale = 1.0;

    /**
     * 타일 키별로 고도 타일 헤더를 보관하는 캐시입니다.
     *
     * @type {import('@union3d/core/UCache').UCache | undefined}
     */
    _headerCache;

    /**
     * 고도 레이어의 식별자, 부모 타일 대체 레벨과 헤더 캐시를 초기화합니다.
     *
     * @param {U3dHeightLayerCO} [opt={}] 고도 레이어 생성 옵션, 생략하면 빈 객체
     */
    constructor(opt = {}) {
        super(opt);
        this._type = UDEF.LAYER_TYPE.HEIGHT;
        this._classtype = 'U3dHeightLayer';
        this._tileName = UDEF.PROCESS.TYPE.HEIGHT;
        this._burnLevels = opt.burnlevels ?? [];
        this._useMaxLevel = false;

        this._majorVersion = 1;
        this._minorVersion = 0;
        this._dataScale = 1.0;
        this._dataOffset = 0.0;
        this._heightScale = 1.0;

        this._headerCache = new UCache();
    }

    /**
     * 고도 레이어의 정적 지형 지오메트리 참조를 보관하는 슬롯입니다. <br>
     * 초기값은 undefined이며 현재 고도 레이어 구현에서는 이 값을 읽거나 사용하지 않습니다.
     *
     * @name U3dHeightLayer.g_taskProcessor
     * @static
     *
     * @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry | undefined}
     */
    static g_taskProcessor = undefined;

    /**
     * 원래 타일 키별로 공유 지형 지오메트리(terrain geometry)를 보관하는 Map입니다. <br>
     * Map과 지오메트리는 같은 참조로 공유하며 항목 제거만으로 지오메트리를 처분하지 않습니다.
     *
     * @name U3dHeightLayer.terrains
     * @static
     *
     * @type {Map<string, import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry>}
     */
    static terrains = new Map();

    /**
     * 처리 경로가 같은 공유 지형 geometry를 조회합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     * @returns {undefined | import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry}
     */
    static getTerrains(key) { return this.terrains.get(key); }

    /**
     * 기존 정적 키 조회용 격자를 등록합니다. 타일 경로에서 처음 조회할 때까지 자원 수명은 호출자가 관리합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} value 캐시에서 공유할 지오메트리
     */
    static setTerrains(key, value) { this.terrains.set(key, value); }

    /**
     * 기존 정적 키 조회용 참조만 제거합니다. <br>
     * 타일에 귀속된 공동 격자의 최종 반환 예약은 유지합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     */
    static deleteTerrains(key) { this.terrains.delete(key); }

    /**
     * 기존 정적 조회 저장소에 원래 타일 키가 등록되어 있는지 확인합니다.
     *
     * @param {string} key 원래 타일 키 문자열입니다.
     * @returns {boolean}
     */
    static hasTerrains(key) { return this.terrains.has(key); }


    /**
     * 같은 실제 타일을 사용하는 고도 레이어들의 공동 격자를 조회합니다.
     * 소유자가 없는 기존 정적 등록은 이 타일에 한 번 귀속합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 조회할 실제 타일입니다.
     * @returns {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry | undefined} 타일의 공동 격자이며 없으면 undefined입니다.
     *
     * @ignore
     */
    static _getTerrainForTile(tile) {
        const owned = terrainByTile.get(tile);
        if (owned) return owned;
        if (tile._disposed) return undefined;
        const legacy = this.getTerrains(tile.getKey());
        if (!legacy || ownedTerrains.has(legacy)) return undefined;
        this._setTerrainForTile(tile, legacy);
        return legacy;
    }

    /**
     * 공동 격자를 실제 타일에 귀속하고 타일의 최종 자원 정리에서 한 번 반환합니다.
     * 정적 키 조회는 호환용으로 유지하며 같은 키의 다른 타일 등록을 해제하지 않습니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 격자의 수명을 소유할 타일입니다. 해제된 타일은 허용하지 않습니다.
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 타일에 소유권을 이전할 격자입니다. 다른 타일 소유 격자는 허용하지 않습니다.
     *
     * @throws {Error} 타일이 해제되었거나 기존 소유권과 충돌하면 발생합니다.
     *
     * @ignore
     */
    static _setTerrainForTile(tile, geometry) {
        const previous = terrainByTile.get(tile);
        if (previous === geometry) return;
        if (tile._disposed || previous || ownedTerrains.has(geometry))
            throw new Error('고도 격자의 타일 소유권이 유효하지 않습니다.');
        const key = tile.getKey();
        tile._addDisposeCallback(
            /**
             * 타일별 등록을 먼저 분리하고 마지막 조회 등록도 같은 격자일 때만 제거한 뒤 소유분을 반환합니다.
             */
            () => {
                terrainByTile.delete(tile);
                FULL_EDIT_REVISIONS.delete(geometry);
                if (this.getTerrains(key) === geometry) this.deleteTerrains(key);
                geometry.dispose();
            });
        terrainByTile.set(tile, geometry);
        ownedTerrains.add(geometry);
        this.setTerrains(key, geometry);
    }

    /**
     * 현재 설정된 지형 높이 배율을 반환합니다.
     *
     * @returns {number} 타일 메시의 Z축에 적용 중인 지형 높이 배율
     */
    getHeightScale() {
        return this._heightScale;
    }

    /**
     * 원본 고도 자료를 변경하지 않고 지형 타일 메시의 Z축 배율을 설정하여 화면의 높낮이를 조정합니다. <br>
     * 입력값은 기존 배율과 곱하지 않고 새 배율로 저장하며, 0.1 미만이면 0.1로 보정합니다. <br>
     * scale을 생략하거나 undefined 또는 null을 전달하면 초기값 1.0을 적용합니다. <br>
     * 문자열을 전달하면 현재 배율과 타일 메시를 변경하지 않고 TypeError가 발생합니다. <br>
     * 호출 시 레이어 캐시에 등록된 타일 중 현재 메시가 있는 타일에는 즉시 적용하고, 아직 메시가 없는 타일에는 이후 고도가 연결될 때 저장된 배율을 적용합니다. <br>
     * 현재 지도 컨트롤러가 지형 충돌을 사용 중이면 모든 타일 배율을 반영한 뒤 현재 카메라 위치의 충돌 높이도 다시 계산합니다.
     *
     * @param {number | null | undefined} [scale=1.0] 지형 타일 메시의 Z축에 설정할 배율, 생략하거나 undefined·null이면 1.0이며 0.1 미만은 0.1로 보정됨
     *
     * @throws {TypeError} scale이 문자열일 때 발생합니다.
     */
    setHeightScale(scale = 1.0) {
        if (scale === null) scale = 1.0;
        if (typeof scale === 'string') throw new TypeError('scale 값은 문자열일 수 없습니다.');

        this._heightScale = Math.max(scale, 0.1);

        const keys = this.getCacheKeys();

        for (const tileKey of keys) {
            if (!tileKey) continue;

            const tile = this._drawArg?.getTile(tileKey);
            // 적용 대상은 이 레이어의 활성 타일이며, 표시 행렬과 경계의 일관성은 타일이 관리한다.
            tile?._setHeightScale(this._heightScale);
        }

        // 일반 control.update()는 아직 적용하지 않은 입력량까지 소비할 수 있으므로,
        // 타일 배율을 모두 바꾼 뒤 충돌 높이만 전용 경로로 한 번 갱신합니다.
        this._drawArg?._app?.getMapControl?.()?._refreshCollisionHeight?.();
    }

    /**
     * 자기 고도 자료를 받지 못한 타일에, 한 단계 위 부모 타일의 고도에서 해당 사분면을 잘라내 대신 적용합니다. <br>
     * 부모가 아직 내려받는 중이면 부모의 로드 완료를 한 번 기다린 뒤 이어서 진행합니다. <br>
     * 성공과 실패는 반환값이 아니라 opt.promise와 타일 작업 상태로 전달합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 부모 고도를 적용할 타일
     * @param {U3dHeightWorkOption} opt 작업 상태와 완료 결과를 받을 옵션
     * @returns {undefined} 항상 undefined이며, 생성 성공 여부는 opt.promise가 받음
     */
    createParentHeight(tile, opt) {
        const {work, promise} = opt;
        if (!defined(tile) || !defined(this._drawArg)) {
            if (defined(promise)) promise.resolve(false);
            return undefined;
        }

        if (tile.isDisposed()) {
            this.resetStateTile(tile);
            work.setMsg('Tile Dispose');
            if (defined(promise)) promise.resolve(false);
            return undefined;
        }

        if (!(tile.getParent()?.getMesh())) {
            this.setStateTile(tile, UDEF.TILE_STATE._end);
            work.setMsg('Not Parent Tile');
            if (defined(promise)) promise.resolve(false);
            return undefined;
        }

        this.setStateTile(tile, UDEF.TILE_STATE._loading);
        const constructor = /**
         * @type {typeof U3dHeightLayer}
         *
         * @ignore
         */ (this.constructor);
        const cache = /** @type {import('@union3d/core/UCache').UCache} */(this._cache);
        const headerCache = /** @type {import('@union3d/core/UCache').UCache} */(this._headerCache);
        const tileParent = /** @type {import('@U3dQuadTile').U3dQuadTile} */(tile.getParent());
        const parentKey = tileParent.getKey();
        // 성공 여부는 전달받은 Promise와 타일 상태에 직접 반영한다.
        // 같은 모드의 부모 geometry에서 사분면 자료를 생성하고 헤더·자식 고도 적용을 이어갑니다.
        const createGeometry = async () => {
            const parentHeader = /** @type {U3dHeightTileHeader | undefined} */(headerCache.get(parentKey));
            let data;
            try {
                data = UHeightUtil.createHeightData(
                    cache.get(parentKey)
                    , constructor._getTerrainForTile(tileParent)
                    , tile._quadname
                    , parentHeader?.noData
                );
            } catch (error) {
                work.setMsg('Error Create Height data');
                this.restartTile(tile);
                promise?.resolve(false);
                return undefined;
            }

            //+ 캐쉬가 없으므로  다시 타일에서 받을 수 있도록 [undefined]한다.
            if (!defined(data)) {
                work.setMsg('Error Create Height data');
                this.restartTile(tile);
                promise?.resolve(false);
                return undefined;
            }

            try {
                // 자식 지오메트리에 부모의 타일별 복원값을 직접 전달하고, 적용 성공 뒤에만 캐시에 확정한다.
                const writeBase = () => { this.updateHeight(tile, data, parentHeader); };
                if (this._app) await this._app._prepareTerrainTile(this, tile, undefined, writeBase);
                else writeBase();
                if (tile.isDisposed() || this._disposed || this._app?.isDisposed()) {
                    promise?.resolve(false);
                    return;
                }
                this.changeHeight(tile);

                cache.add(tile.getKey(), data);
                if (defined(parentHeader)) {
                    const copy = Object.assign({}, parentHeader);
                    headerCache.add(tile.getKey(), copy);
                } else if (headerCache.has(tile.getKey())) {
                    headerCache.remove(tile.getKey());
                }
            } catch (error) {
                // 실패한 자식 자료가 재사용되지 않도록 두 활성 캐시와 작업 상태를 함께 되돌린다.
                cache.remove(tile.getKey());
                headerCache.remove(tile.getKey());
                work.setMsg('Error Apply Parent Height data');
                this.restartTile(tile);
                promise?.resolve(false);
                return undefined;
            }

            this.setStateTile(tile, UDEF.TILE_STATE._end);
            promise?.resolve(true);
        }

        if (constructor._getTerrainForTile(tileParent) !== undefined) {
            createGeometry();
        } else if (tileParent.getWorkStep() === UDEF.PROCESS.WORK_STATE.LOADING) {
            //부모가 아직 로딩 중일때, 로딩이 끝나면 작업을 할 수 있도록 이벤트에 등록하여 준다.
            /** @type {any} */(tileParent).once(U3dEvent.TILE.LOAD, (/** @type {{data: import('@U3dQuadTile').U3dQuadTile}} */ event) => {
            const parent = event.data;
            if (!parent || !parent.isHeightLoaded() || tile.isDisposed()) {
                // 이벤트는 한 번만 수신하므로 다시 시도할 수 있게 LOADING 상태도 함께 해제합니다.
                this.restartTile(tile);
                promise?.resolve(false);
                return;
            }
            createGeometry();
        });
        } else {
            work.setMsg('Error Tile Parent Work');
            this.restartTile(tile);
            if (defined(promise)) promise.resolve(false);
        }
        return;
    }

    /**
     * 고도 표본 배열을 해당 타일이 공유하는 지형 지오메트리의 높이에 반영합니다. <br>
     * 표본 수와 격자 크기가 서로 맞지 않거나 레이어에 애플리케이션이 연결되지 않았으면, 지오메트리를 바꾸기 전에 Error를 발생시킵니다. <br>
     * 같은 타일에 다른 고도 레이어가 이미 적용되어 있으면 값이 없는 표본과 레이어의 그리기 순서를 기준으로 두 고도를 합치고, 최종 고도를 적용한 레이어 이름을 타일에 기록합니다. <br>
     * 높이를 반영한 뒤에는 지오메트리의 높이 범위와 바운딩 볼륨을 갱신하고, 이 타일과 겹치는 커스텀 지형 편집 영역을 함께 적용합니다. <br>
     * ioBuf를 생략하면 아무 상태도 바꾸지 않습니다. <br>
     * ioBuf를 전달할 때는 tile과 하위 클래스가 준비한 격자 설정이 있어야 합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} [tile] 고도를 반영할 타일
     * @param {ArrayLike<number>} [ioBuf] 가로 표본 수와 세로 표본 수의 곱만큼 담긴 고도 표본 배열
     * @param {U3dHeightTileHeader} [headerBuf] 현재 표본의 격자·배율·오프셋·NoData 정보(생략하면 기존 캐시 사용)
     * @returns {undefined | boolean} 고도를 반영하면 true, ioBuf를 생략하면 undefined
     */
    updateHeight(tile, ioBuf, headerBuf) {
        if (!defined(ioBuf)) return;

        const nWidth = /** @type {number} */(this._width);
        const nHeight = /** @type {number} */(this._height);
        const skirt = this._skirt;
        const worldWidth = skirt ? /** @type {number} */(this._segVertex) : /** @type {number} */(this._segVertex) - 2;
        const worldDepth = skirt ? /** @type {number} */(this._segVertex) : /** @type {number} */(this._segVertex) - 2;

        const constructor = /**
         * @type {typeof U3dHeightLayer}
         *
         * @ignore
         */ (this.constructor);
        const tileCommon = /** @type {import('@U3dQuadTile').U3dQuadTile} */(tile);
        if (tileCommon._disposed) throw new Error('Height tile is disposed.');
        const tileExt = /** @type {import('@U3dQuadTile').U3dQuadTile & {_layer: string | undefined}} */(/** @type {unknown} */(tile));
        const effectiveHeader = headerBuf
            ?? /** @type {U3dHeightTileHeader | undefined} */(this._headerCache?.get(tileExt.getKey()));

        // 지오메트리를 만든 뒤에 크기 오류를 발견하면 공유 geometry가 반쯤 갱신될 수 있으므로 먼저 검증합니다.
        if (!Number.isInteger(nWidth) || nWidth <= 0 || !Number.isInteger(nHeight) || nHeight <= 0)
            throw new Error(`Height tile dimensions must be positive integers: ${nWidth}x${nHeight}.`);
        if (defined(effectiveHeader)
            && (effectiveHeader.width !== nWidth || effectiveHeader.height !== nHeight)) {
            throw new Error(`Height tile dimensions mismatch: expected ${nWidth}x${nHeight}, actual ${effectiveHeader.width}x${effectiveHeader.height}.`);
        }
        if (ioBuf.length !== nWidth * nHeight) {
            throw new Error(`Height sample count mismatch: expected ${nWidth * nHeight}, actual ${ioBuf.length}.`);
        }

        const skirtVertexCount = skirt ? 2 : 0;
        const geometryWidth = worldWidth + 1;
        const geometryHeight = worldDepth + 1;
        if (geometryWidth !== nWidth + skirtVertexCount || geometryHeight !== nHeight + skirtVertexCount) {
            throw new Error(
                `Height geometry grid mismatch: samples ${nWidth}x${nHeight}, geometry ${geometryWidth}x${geometryHeight}, skirt ${Boolean(skirt)}.`
            );
        }

        const app = /** @type {import('@U3dApp').U3dApp | undefined} */(this._app);
        if (!defined(app))
            throw new Error('Height layer app is not initialized.');

        /** @type {import('@U3dLayer').U3dLayer | undefined} */ let targetLayer;
        let override = false;
        if (tileExt._layer && tileExt._layer !== this._name) {
            // 공유 geometry를 만들기 전에 병합 대상의 존재와 우선순위를 확정하여 실패 시 부분 geometry를 남기지 않습니다.
            targetLayer = app.getLayer(tileExt._layer);
            if (!defined(targetLayer))
                throw new Error('targetLayer is null!');
            override = targetLayer._renderOrder < this._renderOrder;
        }

        // 정점마다 동일한 앱 설정을 조회하지 않고 타일 갱신당 한 번만 계산합니다.
        const shouldRecomputeNormals = app.getImproveValue() > UDEF.IMPROVE_TEXTURE_LEVEL['low'];

        // 투영된 지형 높이로 변환하기 위해 월드 좌표(EPSG:3857)의 단위 길이에 대응하는 실제 거리의 역수를 사용합니다.
        const realScale = 1 / UMathEngine.getRealScaleAtGoogle(tileCommon._centerY);
        let _geometry = constructor._getTerrainForTile(tileCommon);
        if (!_geometry) {
            _geometry = new UPlaneBufferGeometry(
                tileCommon._LongitudeSpan,
                tileCommon._LatitudeSpan,
                worldWidth,
                worldDepth,
                tileCommon._minx,
                tileCommon._maxy,
                skirt,
                0
            ); //스케일로 크기 조절
            constructor._setTerrainForTile(tileCommon, _geometry);
        }
        const geometry = /** @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} */(_geometry);

        // 공유 정점·노멀 배열에 고도를 반영하고 높이 범위를 받습니다. 자원 참조와 타일 소유 레이어는 여기서 유지합니다.
        const {maxHeight, minHeight, merged} = INTERNAL.applyHeightSamples(
            this, tileExt, geometry, ioBuf, nWidth, nHeight, effectiveHeader,
            realScale, shouldRecomputeNormals, override
        );
        if (merged) {
            if (override) {
                tileExt._layer = this._name;
            } else {
                tileExt._layer = /** @type {import('@U3dLayer').U3dLayer} */(targetLayer)._name;
            }
        } else {
            tileExt._layer = this._name;
        }

        geometry._maxHeight = maxHeight;
        geometry._minHeight = minHeight;
        /** @type {import('three').Box3} */(geometry.boundingBox).max.z = /** @type {number} */(maxHeight);
        /** @type {import('three').Box3} */(geometry.boundingBox).min.z = /** @type {number} */(minHeight);
        /** @type {import('three').Box3} */(geometry.boundingBox).getBoundingSphere(/** @type {import('three').Sphere} */(geometry.boundingSphere));

        this.updateGeometryWidthBoxList(geometry, tileCommon);
        // 편집이 바꾼 표면까지 포함해야 카메라와 공간 검색이 같은 높이 범위를 사용한다.
        INTERNAL.updateEditedHeightBounds(geometry);

        // 공유 속성을 재사용하는 고도 재적용도 GPU에 전달되도록 계산 입력의 변경을 먼저 표시합니다.
        geometry.attributes.position.needsUpdate = true;
        TERRAIN_NORMAL_UPDATER._update(tileCommon, geometry, {
            maxLevel: this._maxlevel, allowParent: !merged, recomputeNormals: shouldRecomputeNormals,
            source: merged ? undefined : this._getSurfaceNormalSource(ioBuf, effectiveHeader), realScale
        });
        this._drawArg?._invalidateTerrainHeightCache?.(tileCommon.getKey());

        return true;
    }

    /**
     * 이전에 받아 보관해 둔 고도 표본과 헤더를 화면에 있는 같은 타일에 다시 적용합니다. <br>
     * 커스텀 지형 편집처럼 원본 고도는 그대로 두고 결과만 다시 계산해야 할 때 사용합니다. <br>
     * 보관된 고도나 화면 타일을 찾지 못하면 아무 상태도 바꾸지 않고 false를 반환합니다.
     *
     * @param {U3dHeightUserTileInfoOption} _tile 고도를 다시 적용할 타일을 지정하는 정보
     * @param {string} [skey] 보관된 고도를 찾을 키, 생략하면 _tile의 x·y·level로 만든 키
     * @returns {boolean} 원본 고도를 동기로 다시 적용했으면 true, 자료가 없거나 공통 편집 표면의 갱신을 예약했으면 false
     */
    updateHeightByUser(_tile, skey) {
        if (!defined(_tile)) return false;
        const cache = /** @type {import('@union3d/core/UCache').UCache} */(this._cache);
        const headerCache = /** @type {import('@union3d/core/UCache').UCache} */(this._headerCache);

        if (!defined(skey))
            skey = cache.createKey(_tile.x, _tile.y, _tile.level);

        const arrayBuffer = cache.get(skey);

        if (!defined(arrayBuffer)) return false;

        const headBuffer = headerCache.get(skey);

        const rtile = /** @type {import('@UDrawArg').UDrawArg} */(this._drawArg).getTile(skey);

        if (!defined(rtile)) return false;

        if (this._app?._hasTerrainEditor(true)) {
            // 동기 boolean은 준비 예약을 성공으로 보고하지 않습니다. 완료는 앱의 Promise 경로로 기다립니다.
            void this._app._refreshTerrainRegion({minX: rtile._minx, minY: rtile._miny, maxX: rtile._maxx, maxY: rtile._maxy});
            return false;
        }

        //스커트 작업이 된게 있으면 새로 스커트 작업을 해야됨으로 지워준다.
        if (rtile.getSkirtInfo())
            rtile.clearSkirtInfo();

        const app = /** @type {import('@U3dApp').U3dApp | undefined} */ (this._app);
        const revision = app ? UHeightEditOrderManager.forApp(app)._getEditRevision() : null;
        //+ 원본자료 활용 재로딩
        this.updateHeight(rtile, arrayBuffer, headBuffer);

        this.changeHeight(rtile);
        if (revision) this.#rememberEditAppliedState(rtile, arrayBuffer, headBuffer, revision);

        return true;
    }

    /**
     * 직전 편집까지 반영한 타일에 새 평탄 사각 편집만 추가합니다. <br>
     * 원본·격자·적용 순서가 달라졌으면 변경 없이 false를 반환하여 원본 복원을 요청합니다.
     *
     * @param {U3dHeightUserTileInfoOption} info 다시 적용할 타일 정보
     * @param {import('@union3d/analy/CustomLand').CustomLand} customLand 마지막 순서로 추가한 편집
     * @returns {boolean} 증분 반영 완료 여부
     */
    _tryApplyFlatEditAddition(info, customLand) {
        // 재정의된 고도 처리의 부수 효과를 생략하지 않도록 기본 함수일 때만 기존 결과를 재사용한다.
        const native = U3dHeightLayer.prototype;

        if (this.updateHeightByUser !== native.updateHeightByUser || this.updateHeight !== native.updateHeight
            || this.changeHeight !== native.changeHeight || this.updateGeometryWidthBoxList !== native.updateGeometryWidthBoxList) return false;

        const app = /** @type {import('@U3dApp').U3dApp | undefined} */ (this._app);
        const drawArg = /** @type {import('@UDrawArg').UDrawArg | undefined} */ (this._drawArg);
        if (!app || !this._cache || !this._headerCache || !drawArg) return false;

        const key = this._cache.createKey(info.x, info.y, info.level);
        const tile = drawArg.getTile(key);

        // 타일의 최종 고도 결과가 현재 레이어에 속해야 다른 레이어의 결과를 덮어쓰지 않는다.
        if (!tile || tile.isDisposed() || !tile.isHeightLoaded()
            || (/** @type {import('@U3dQuadTile').U3dQuadTile & Partial<{_layer: string}>} */ (tile))._layer !== this._name) return false;
        const constructor = /** @type {typeof U3dHeightLayer} */ (this.constructor);
        const geometry = constructor._getTerrainForTile(tile);

        // 화면 메시와 같은 정점·편집 자료를 공유해야 수정 결과와 다음 재사용 판정이 일치한다.
        if (!geometry || !hasSharedHeightGeometry(tile, geometry)) return false;
        const state = this.#editAppliedStates.get(geometry);
        const manager = UHeightEditOrderManager.forApp(app);
        const position = /** @type {import('three').BufferAttribute} */ (geometry.attributes.position);
        const samples = this._cache.get(key), header = this._headerCache.get(key);
        const scale = tile.getScale(), offset = geometry.getOffset();

        // 마지막 반영 이후 새 편집 하나만 맨 뒤에 추가됐는지 확인한다.
        // 원본·정점의 참조와 변경 번호, 설정이 기록과 다르면 호출자가 원본부터 다시 적용하게 한다.
        if (!state || state.tile !== tile || !manager._canAppendEdit(customLand, state.revision)
            || state.samples !== samples || state.header !== header || state.position !== position
            || state.positions !== position.array || state.positionVersion !== position.version
            || state.skirt !== this._skirt || state.width !== this._width || state.height !== this._height
            || state.dataScale !== this._dataScale || state.dataOffset !== this._dataOffset
            || state.defaultHeight !== this._defaultHeight || state.scaleX !== scale.x || state.scaleY !== scale.y
            || state.offsetX !== offset.x || state.offsetY !== offset.y
            || state.headerScale !== header?.scale || state.headerOffset !== header?.offset || !Object.is(state.headerNoData, header?.noData)
            || (header && (header.width !== state.width || header.height !== state.height))) return false;
        // 편집 범위와 정점 보호를 관리하는 함수가 재정의됐다면 기본 처리와 같은 결과를 보장할 수 없다.
        const nativeGeometry = UPlaneBufferGeometry.prototype;
        if (geometry.setCustomBox !== nativeGeometry.setCustomBox || geometry.getCustomBox !== nativeGeometry.getCustomBox
            || geometry.markEditedVertex !== nativeGeometry.markEditedVertex || geometry.clearCustomBox !== nativeGeometry.clearCustomBox
            || geometry.getOffset !== nativeGeometry.getOffset || geometry.getOffsetBox !== nativeGeometry.getOffsetBox) return false;

        // 적용 도중 다른 편집이 등록됐는지 나중에 확인할 수 있도록 시작 상태를 보관한다.
        const revision = manager._getEditRevision();

        // 여기서 원본 복원과 과거 편집 재검색을 생략하고, 현재 지형에 새 편집 하나를 실제로 적용한다.
        if (!UHeightUtil._applyFlatEditAddition(geometry, customLand, this._skirt, tile)) return false;

        // 이전 높이의 스커트 정보는 다시 만들게 비우고, 공간 판정 경계도 새 높이에 맞춘다.
        if (tile.getSkirtInfo()) tile.clearSkirtInfo();
        this.#updateEditedHeightBounds(geometry);

        // 공유 정점 배열을 제자리에서 바꿨으므로 GPU에도 변경된 높이를 다시 올려야 한다.
        position.needsUpdate = true;
        TERRAIN_NORMAL_UPDATER._update(tile, geometry, {
            maxLevel: this._maxlevel, allowParent: true,
            recomputeNormals: app.getImproveValue() > UDEF.IMPROVE_TEXTURE_LEVEL['low']
        });
        this.changeHeight(tile);
        // 다음 신규 편집의 재사용 기준을 새 결과로 갱신한다. 적용 도중 등록 상태가 바뀌었으면 기록을 버린다.
        this.#rememberEditAppliedState(tile, samples, header, revision, true);
        return true;
    }

    /**
     * 반영 완료 상태를 격자별로 기록하며 재진입으로 다른 편집이 등록됐으면 기록을 버립니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 반영한 타일
     * @param {ArrayLike<number>} samples 원본 고도 표본
     * @param {U3dHeightTileHeader | undefined} header 원본 헤더
     * @param {object} revision 반영을 시작한 편집 등록 상태
     * @param {boolean} [addition=false] 직전 상태에서 증분 반영을 마쳤는지 여부
     */
    #rememberEditAppliedState(tile, samples, header, revision, addition = false) {
        const constructor = /** @type {typeof U3dHeightLayer} */ (this.constructor);
        const geometry = constructor._getTerrainForTile(tile);
        // 기록은 격자를 키로 보관하므로, 대응하는 격자가 없으면 재사용 기준을 남길 수 없다.
        if (!geometry) return;
        const app = /** @type {import('@U3dApp').U3dApp | undefined} */ (this._app);
        const manager = app ? UHeightEditOrderManager.forApp(app) : null;
        // 전체 재적용에서 이 격자에 어떤 관리자의 어떤 등록 상태를 반영했는지 나타내는 기록이다.
        const full = FULL_EDIT_REVISIONS.get(geometry);
        if (
            // 앱 연결이 없으면 어떤 편집 집합을 반영한 결과인지 확인할 수 없다.
            !manager
            // 적용 도중 등록·삭제 등이 일어났으면 시작 시점의 결과를 최신 상태로 기록하지 않는다.
            || manager._getEditRevision() !== revision
            // 화면 메시와 고도 원본의 정점·편집 자료가 달라졌으면 표시 결과의 재사용 기준이 될 수 없다.
            || !hasSharedHeightGeometry(tile, geometry)
            // 새 편집 추가는 이전 결과의 검사를 이미 통과했다. 전체 재적용일 때만 아래 기록을 더 확인한다.
            || (!addition && (
                // 전체 적용 기록이 없으면 이 타일의 등록 편집들을 모두 반영한 결과인지 확인할 수 없다.
                !full
                // 다른 순서 관리자의 결과는 현재 앱의 편집 집합을 반영한 결과로 간주할 수 없다.
                || full.manager !== manager
                // 전체 적용이 이번 요청과 다른 등록 상태를 기준으로 끝났으면 재사용하지 않는다.
                || full.revision !== revision
            ))
        ) {
            // 새 기록만 생략하면 예전 기록이 남으므로, 다음 추가가 오래된 결과에서 시작하지 못하게 지운다.
            this.#editAppliedStates.delete(geometry);
            return;
        }
        const position = /** @type {import('three').BufferAttribute} */ (geometry.attributes.position);
        const scale = tile.getScale(), offset = geometry.getOffset();
        // 원본·정점 자료는 복사하지 않고 참조를 보관하며, 변경 번호와 설정값은 이 시점의 값으로 기록한다.
        this.#editAppliedStates.set(geometry, {
            // 같은 격자라도 다른 타일에 연결됐으면 이전 결과를 재사용하지 않도록 타일 객체를 기억한다.
            tile,
            // 숫자 순번이 아닌 등록 상태 식별자다. 다음 편집이 이 상태 바로 뒤에 추가됐는지 비교한다.
            revision,
            // 원본 고도 표본 배열이 교체됐는지 확인할 참조다.
            samples,
            // 원본 고도 헤더 객체의 교체를 확인한다. 같은 객체 내부의 변경은 아래에 저장하는 헤더 값들로 확인한다.
            header,
            // 정점 속성 객체와 그 안의 배열은 각각 교체될 수 있으므로 두 참조를 따로 기억한다.
            position,
            positions: position.array,
            // 참조가 같아도 정점 속성의 갱신 표시가 있었는지 구분하는 변경 번호다.
            positionVersion: position.version,
            // 스커트 사용 여부가 바뀌면 정점 처리 범위가 달라지므로 함께 비교한다.
            skirt: this._skirt,
            // 원본 고도 표본의 가로·세로 크기다. 표본 격자 구성이 바뀐 결과를 이어 쓰지 않게 한다.
            width: this._width,
            height: this._height,
            // 원본 표본을 높이로 환산할 때 사용하는 레이어 기본 배율과 오프셋이다.
            dataScale: this._dataScale,
            dataOffset: this._dataOffset,
            // 스커트 기본 고도가 바뀌면 원본부터 다시 구성해야 하므로 저장한다.
            defaultHeight: this._defaultHeight,
            // 타일의 XY 축척과 격자의 XY 오프셋이 달라지면 편집 영역과 정점의 위치 관계도 달라진다.
            scaleX: scale.x,
            scaleY: scale.y,
            offsetX: offset.x,
            offsetY: offset.y,
            // 같은 헤더 객체라도 높이 환산 배율·오프셋이 바뀔 수 있으므로 값 자체도 보관한다.
            headerScale: header?.scale,
            headerOffset: header?.offset,
            // 자료 없음으로 취급할 표본값이 바뀌어도 이전 높이 결과를 그대로 재사용하지 않게 한다.
            headerNoData: header?.noData
        });
    }

    /**
     * 스커트의 내려간 가장자리를 제외한 현재 고도 범위로 공간 경계를 갱신합니다.
     *
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 편집한 공유 격자
     * @param {number} [min] 기록 중 검증한 전체 표면의 최솟값
     * @param {number} [max] 기록 중 검증한 전체 표면의 최댓값
     */
    #updateEditedHeightBounds(geometry, min, max) {
        if (min === undefined || max === undefined) {
            const position = geometry.attributes.position, width = Math.sqrt(position.count);
            const edge = this._skirt ? 1 : 0;
            min = Infinity; max = -Infinity;
            for (let y = edge; y < width - edge; y++) {
                for (let x = edge; x < width - edge; x++) {
                    const z = position.array[(y * width + x) * 3 + 2];
                    min = Math.min(min, z); max = Math.max(max, z);
                }
            }
        }
        if (!Number.isFinite(min) || !Number.isFinite(max) || !geometry.boundingBox || !geometry.boundingSphere) return;
        geometry._minHeight = min; geometry._maxHeight = max;
        geometry.boundingBox.min.z = min; geometry.boundingBox.max.z = max;
        geometry.boundingBox.getBoundingSphere(geometry.boundingSphere);
    }

    /**
     * 타일 키로 등록된 공유 지형 지오메트리를 타일 메시에 연결하고 고도 적용이 끝난 상태로 표시합니다. <br>
     * 연결하는 메시에는 현재 지형 높이 배율을 함께 적용합니다. <br>
     * 등록된 지오메트리나 타일 메시가 없으면 아무 상태도 바꾸지 않습니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 지형 지오메트리를 연결할 타일
     */
    changeHeight(tile) {
        const constructor = /**
         * @type {typeof U3dHeightLayer}
         *
         * @ignore
         */ (this.constructor);
        const geometry = constructor._getTerrainForTile(tile);
        if (!defined(geometry) || !defined(tile._mesh))
            return;

        tile._setHeightScale(this.getHeightScale());

        tile.changeGeometry(geometry);
        TERRAIN_NORMAL_UPDATER._attach(tile, geometry);
        tile.setHeightLoaded();
    }

    /**
     * 사용자가 지형 높이를 직접 편집해 등록한 영역(CustomLand) 가운데 대상 타일과 겹치는 것을 지형 지오메트리에 반영합니다. <br>
     * 반영하기 전에 이 지오메트리에 이미 적용해 둔 편집 영역을 모두 지우므로, 등록된 편집이 하나도 없으면 편집 이전의 지형으로 돌아갑니다.
     *
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 편집 영역을 반영할 타일의 지형 지오메트리
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 편집 영역을 찾을 검색 범위를 제공하는 타일
     */
    updateGeometryWidthBoxList(geometry, tile) {
        FULL_EDIT_REVISIONS.delete(geometry);
        // 새 편집기는 원본 합성 이후 한 번만 적용합니다. legacy facade는 화면 선택용 파생 자료입니다.
        if (this._app?._hasTerrainEditor()) {
            geometry.clearCustomBox();
            return;
        }
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */(this._drawArg);
        const _tile = /** @type {import('@U3dQuadTile').U3dQuadTile} */(tile);

        const editMap = drawArg.getEditHeightBoxList();
        if (!editMap || editMap.size === 0) {
            if ((/** @type {Map<string, unknown>} */(geometry.getCustomBox())).size > 0) geometry.clearCustomBox();
            return;
        }

        if (!geometry.boundingBox)
            geometry.computeBoundingBox();

        const app = /** @type {import('@U3dApp').U3dApp} */(this._app);
        const indexManager =  /** @type {any} */ (app.getIndexManager());
        const results = indexManager?.search(
            _tile._minx,
            _tile._miny,
            _tile._maxx,
            _tile._maxy,
            'CustomLand'
        );
        geometry.clearCustomBox();
        const manager = UHeightEditOrderManager.forApp(app);
        const revision = manager._getEditRevision();
        const lands = manager.order(results);
        const native = UPlaneBufferGeometry.prototype;
        const handled = geometry.setCustomBox === native.setCustomBox && geometry.getCustomBox === native.getCustomBox
            && geometry.markEditedVertex === native.markEditedVertex
            && typeof UHeightUtil._applyFlatEditList === 'function'
            && UHeightUtil._applyFlatEditList(geometry, lands, this._skirt, tile);
        if (!handled) {
            for (const customLand of lands) UHeightUtil.updateGeometryWidthBox(geometry, customLand, this._skirt, tile);
        }
        if (lands.length > 0 && manager._getEditRevision() === revision && lands.every(land => manager.getSequence(land) !== null)) {
            FULL_EDIT_REVISIONS.set(geometry, {manager, revision});
        }
    }

    /**
     * 준비된 편집 표면을 공유 타일 격자에 기록합니다. 비동기 준비는 앱에서 먼저 끝냅니다.
     * 물리 높이는 정점의 월드 Y에서 렌더 좌표로 환산하며 기존 UV와 인덱스를 유지합니다.
     * 편집된 경계는 같은 XY의 스커트에도 높이와 선택 표시를 적용합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 출력 타일
     * @param {Array<number>} indices 조회점에 대응하는 정점 인덱스
     * @param {UHeightSurfaceSamples} samples 준비된 물리 높이와 선택 표시
     * @param {Array<UTerrainEditRecord>} records 타일 주변 공간 검색으로 고른 현재 편집 기록
     * @param {function(UTerrainRectanglesRegion, UTerrainBounds):ReadonlyArray<UTerrainBounds>} [getRectangleCandidates] 타일 범위의 사각형 후보 조회
     * @param {Float32Array} [localHeights] indices 순서로 준비한 표시 격자의 Z 좌표
     * @returns {boolean} 높이·선택·법선 또는 공유 상태가 달라져 메시를 다시 연결해야 하는지 여부
     * @ignore
     */
    _applyTerrainSurface(tile, indices, samples, records, getRectangleCandidates, localHeights) {
        if (samples.status !== 'ready') return false;
        return this.#writeTerrainSurface(tile, indices, samples, records, getRectangleCandidates, undefined, localHeights);
    }

    /**
     * 새 사각형에 들어오는 정점만 이미 표시 중인 고도 격자에 즉시 덮어씁니다.
     * 적용 순서가 가장 뒤인 새 높이 지정 편집을 호출자가 전달합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 출력 타일
     * @param {ReadonlyArray<UTerrainBounds>} rectangles 이번에 추가하는 사각형
     * @param {UTerrainEditRecord} record 편집 식별자와 목표 높이의 출처
     * @returns {boolean} 처리했으면 true, 기준 표면 경로가 필요하면 false
     * @ignore
     */
    _applyTerrainRectanglePreview(tile, rectangles, record) {
        const {operation, region} = record;
        const tileLayer = /** @type {import('@U3dQuadTile').U3dQuadTile & Partial<{_layer: string}>} */ (tile)._layer;
        if (region?.kind !== 'rectangles' || operation.kind !== 'setHeight' || !Number.isFinite(operation.height)
            || this.isDisposed() || tile.isDisposed() || !tile.isHeightLoaded() || tileLayer !== this._name
            || this._applyTerrainSurface !== U3dHeightLayer.prototype._applyTerrainSurface) return false;

        const geometry = U3dHeightLayer._getTerrainForTile(tile);
        if (!(geometry instanceof UPlaneBufferGeometry) || !hasSharedHeightGeometry(tile, geometry)) return false;
        const position = geometry.attributes.position;
        const columns = geometry._uwidth, rows = geometry._uheight, edge = geometry.getSkirtIndex();
        if (!position || !geometry.attributes.normal || position.itemSize !== 3 || geometry.editedVertexMask.length !== position.count
            || !(position.array instanceof Float32Array || position.array instanceof Float64Array)
            || columns === undefined || !Number.isInteger(columns) || columns !== rows
            || columns * columns !== position.count || columns - 2 * edge < 2 || edge !== (this._skirt ? 1 : 0)) return false;

        const tileBounds = {minX: tile._minx, minY: tile._miny, maxX: tile._maxx, maxY: tile._maxy};
        if (!(tileBounds.minX < tileBounds.maxX && tileBounds.minY < tileBounds.maxY)) return false;
        // 부모 메시의 고도 상속에도 이번 획의 타일 내부 범위를 전달합니다.
        const addedBounds = INTERNAL.findTerrainRectangleBounds(rectangles, tileBounds);
        if (!addedBounds) return true;
        const scale = tile.getScale(), offset = geometry.getOffset();
        if (!Number.isFinite(scale.x) || !Number.isFinite(scale.y) || scale.x === 0 || scale.y === 0
            || !Number.isFinite(offset.x) || !Number.isFinite(offset.y)) return false;
        // 이미 반영한 사각형은 건너뛰고 이번 입력의 정점만 같은 출력 경로로 보냅니다.
        const indices = INTERNAL.findTerrainVertices(geometry, scale, offset, rectangles);
        if (this.#writeTerrainSurface(tile, indices, operation.height, [record], undefined, addedBounds)) this.changeHeight(tile);
        return true;
    }

    /**
     * 표면 표본 또는 일정한 물리 높이를 공유 격자에 기록합니다.
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 출력 타일
     * @param {Array<number>} indices 출력 정점 인덱스
     * @param {UHeightSurfaceSamples | number} samples 준비된 표본 또는 새 사각형의 일정한 물리 높이
     * @param {Array<UTerrainEditRecord>} records 타일에 등록할 편집 기록
     * @param {function(UTerrainRectanglesRegion, UTerrainBounds):ReadonlyArray<UTerrainBounds>} [getRectangleCandidates] 타일 범위의 사각형 후보 조회
     * @param {UTerrainBounds} [addedBounds] 기존 편집 범위를 유지하며 이번 획에 추가할 타일 내부 범위
     * @param {Float32Array} [localHeights] indices 순서로 준비한 표시 격자의 Z 좌표
     * @returns {boolean} 메시 재연결 필요 여부
     */
    #writeTerrainSurface(tile, indices, samples, records, getRectangleCandidates, addedBounds, localHeights) {
        const geometry = U3dHeightLayer._getTerrainForTile(tile);
        if (!geometry || tile.isDisposed()) return false;
        const position = geometry.attributes.position;
        const positions = position.array;
        const isFloat32 = positions instanceof Float32Array;
        const preparedHeights = isFloat32 && localHeights instanceof Float32Array && localHeights.length === indices.length
            ? localHeights : undefined;
        const scale = tile.getScale(), offset = geometry.getOffset();
        const shared = hasSharedHeightGeometry(tile, geometry);
        const edge = geometry.getSkirtIndex();
        const gridWidth = Math.sqrt(position.count);
        const interiorWidth = gridWidth - edge * 2;
        let coversInterior = isFloat32 && position.itemSize === 3 && !position.normalized
            && edge === (this._skirt ? 1 : 0) && Number.isInteger(gridWidth)
            && gridWidth === geometry._uwidth && gridWidth === geometry._uheight
            && interiorWidth > 0 && indices.length === interiorWidth * interiorWidth;
        let nextInteriorIndex = edge * (gridWidth + 1);
        let rowEnd = nextInteriorIndex + interiorWidth;
        let minHeight = Infinity, maxHeight = -Infinity;
        let heightChanged = false, selectionChanged = false;
        let previousWorldY = NaN;
        let realScaleAtY = 1;
        FULL_EDIT_REVISIONS.delete(geometry);
        this.#editAppliedStates.delete(geometry);
        indices.forEach((vertexIndex, sampleIndex) => {
            const selected = (typeof samples === 'number' || samples.edited[sampleIndex]) ? 1 : 0;
            let height = preparedHeights?.[sampleIndex];
            if (height === undefined) {
                const meters = typeof samples === 'number' ? samples : samples.valid[sampleIndex] ? samples.heights[sampleIndex] : null;
                // 삭제 뒤 원본이 NoData이면 예전 편집 높이를 남기지 않고 엔진 예약값으로 복원합니다.
                height = UDEF.TERRAIN_NO_DATA;
                if (meters !== null) {
                    const y = positions[vertexIndex * 3 + 1] * scale.y + offset.y;
                    // 같은 행에서는 실제 월드 Y가 같으므로 미터 환산 배율을 재사용합니다.
                    if (y !== previousWorldY) {
                        realScaleAtY = UMathEngine.getRealScaleAtGoogle(y);
                        previousWorldY = y;
                    }
                    height = meters / realScaleAtY;
                }
                if (isFloat32) height = Math.fround(height);
            }
            // 같은 Float32 값을 다시 기록할 때 속성 변경 번호를 유지하여 법선·GPU·경계를 재사용합니다.
            const zIndex = vertexIndex * 3 + 2;
            if (positions[zIndex] !== height) { positions[zIndex] = height; heightChanged = true; }
            // 개수가 같아도 중복이나 누락이 있으면 전체 표면의 경계로 사용할 수 없습니다.
            if (coversInterior && vertexIndex !== nextInteriorIndex) coversInterior = false;
            if (coversInterior) {
                const z = positions[zIndex];
                minHeight = Math.min(minHeight, z); maxHeight = Math.max(maxHeight, z);
                nextInteriorIndex++;
                if (nextInteriorIndex === rowEnd) {
                    nextInteriorIndex += edge * 2;
                    rowEnd += gridWidth;
                }
            }
            if (geometry.editedVertexMask[vertexIndex] !== selected) {
                geometry.editedVertexMask[vertexIndex] = selected;
                selectionChanged = true;
            }
        });
        if (edge === 1 && (heightChanged || selectionChanged)) {
            const skirtChange = INTERNAL.syncEditedSkirt(geometry, this._defaultHeight ?? geometry.getDefaultHeight());
            heightChanged ||= skirtChange.heightChanged;
            selectionChanged ||= skirtChange.selectionChanged;
        }
        // 기준 표면은 최신 후보로 영역 지도를 교체하고, 즉시 반영은 기존 기록의 범위를 보존합니다.
        const boxes = /** @type {Map<string, UPlaneCustomBox>} */(geometry.getCustomBox());
        if (!addedBounds) boxes.clear();
        const columns = /** @type {number} */(geometry._uwidth), rows = /** @type {number} */(geometry._uheight);
        const dx = (tile._maxx - tile._minx) / (columns - edge * 2 - 1);
        const dy = (tile._maxy - tile._miny) / (rows - edge * 2 - 1);
        const tileBounds = {minX: tile._minx, minY: tile._miny, maxX: tile._maxx, maxY: tile._maxy};
        for (const record of records) {
            let box = addedBounds ?? record.bounds;
            if (box.maxX < tileBounds.minX || box.minX > tileBounds.maxX
                || box.maxY < tileBounds.minY || box.minY > tileBounds.maxY) continue;
            if (!addedBounds && record.region?.kind === 'rectangles') {
                const candidates = getRectangleCandidates?.(record.region, tileBounds) ?? record.region.rectangles;
                const localBounds = INTERNAL.findTerrainRectangleBounds(candidates, tileBounds);
                if (!localBounds) continue;
                box = localBounds;
            }
            const targetHeight = 'height' in record.operation ? record.operation.height ?? 0 : 0;
            // 기존 custom box 소비자는 월드 좌표가 아닌 스커트 포함 격자 인덱스를 읽습니다.
            const left = Math.max(edge, Math.floor((box.minX - tile._minx) / dx) + edge);
            const top = Math.max(edge, Math.floor((tile._maxy - box.maxY) / dy) + edge);
            const right = Math.min(columns - edge - 1, Math.ceil((box.maxX - tile._minx) / dx) + edge);
            const bottom = Math.min(rows - edge - 1, Math.ceil((tile._maxy - box.minY) / dy) + edge);
            const previous = addedBounds ? boxes.get(record.editId) : undefined;
            const centerY = tile._centerY;
            if (centerY !== previousWorldY) {
                realScaleAtY = UMathEngine.getRealScaleAtGoogle(centerY);
                previousWorldY = centerY;
            }
            geometry.setCustomBox(Math.min(left, previous?.minx ?? left), Math.min(top, previous?.miny ?? top),
                Math.max(right, previous?.maxx ?? right), Math.max(bottom, previous?.maxy ?? bottom),
                targetHeight / realScaleAtY, record.editId);
        }
        if (heightChanged) {
            if (coversInterior && nextInteriorIndex === (gridWidth - edge) * gridWidth + edge) {
                this.#updateEditedHeightBounds(geometry, minHeight, maxHeight);
            } else this.#updateEditedHeightBounds(geometry);
            position.needsUpdate = true;
        }
        const normalVersion = /** @type {import('three').BufferAttribute} */ (geometry.attributes.normal).version;
        // 높이가 같아도 부모 법선·품질 변경은 확인하고 재계산 여부는 법선 서비스의 stamp로 판정합니다.
        const allowParent = boxes.size > 0 || !geometry.editedVertexMask.some(value => value === 1);
        TERRAIN_NORMAL_UPDATER._update(tile, geometry, {maxLevel: this._maxlevel, allowParent,
            recomputeNormals: (this._app?.getImproveValue() ?? 0) > UDEF.IMPROVE_TEXTURE_LEVEL.low});
        const reconnect = heightChanged || selectionChanged
            || /** @type {import('three').BufferAttribute} */ (geometry.attributes.normal).version !== normalVersion || !shared;
        if (reconnect) tile.clearSkirtInfo();
        if (heightChanged || !shared) this._drawArg?._invalidateTerrainHeightCache(tile.getKey());
        return reconnect;
    }

    /**
     * 이 레이어의 고도 헤더와 타일 캐시·요청을 정리합니다. 공동 격자는 실제 타일의 최종 해제까지 유지합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 해제할 타일
     * @param {Partial<{ deletefunc: Function; }>} [opt] 상위 레이어에 전달할 타일 해제 옵션
     *
     * @throws {Error} 단일 실패는 원래 오류를, 복수 실패는 errors 배열을 가진 오류를 전달합니다.
     */
    disposeTile(tile, opt) {
        const _tile = /** @type {import('@U3dQuadTile').U3dQuadTile} */(tile);
        const headerCache = /** @type {import('@union3d/core/UCache').UCache | undefined} */this._headerCache;
        /** @type {Array<unknown>} */
        const errors = [];
        // 레이어만 해제해도 다른 레이어가 같은 격자를 사용한다. 실제 반환은 타일의 종료 콜백이 맡는다.
        const geometry = terrainByTile.get(tile);
        if (geometry) this.#editAppliedStates.delete(geometry);
        try {
            if (headerCache?.has(_tile._key)) headerCache.remove(_tile._key);
        } catch (error) { errors.push(error); }
        try { super.disposeTile(tile, opt); } catch (error) { errors.push(error); }
        if (errors.length === 1) throw errors[0];
        if (errors.length) throw Object.assign(new Error('고도 타일 자원 해제에 실패했습니다.'), {errors});
    }

    /**
     * 고도 레이어를 화면에 표시하거나 숨깁니다. <br>
     * 지형 형태가 달라지므로 표시 여부를 바꾸기 전에 화면의 쿼드트리 타일을 모두 버리고 다시 만듭니다.
     *
     * @override
     *
     * @param {boolean} show 표시하려면 true, 숨기려면 false
     * @param {boolean} [refresh=true] 상위 레이어의 즉시 화면 갱신 요청 여부입니다. 쿼드트리 재시작은 이 값과 관계없이 수행합니다.
     */
    show(show, refresh = true) {
        const drawArg = /** @type {import('@UDrawArg').UDrawArg} */(this._drawArg);
        if (!defined(drawArg))
            return;
        const app = drawArg._app;
        if (!defined(app))
            return;

        app.restartTerrainQuadTree();
        U3dLayer.prototype.show.call(this, show, refresh);
    }

    /**
     * 이 고도 레이어에서 처리 중인 타일 작업 수를 반환합니다.
     *
     * @override
     *
     * @returns {number} 타일 처리기의 진행 작업 수이며 처리기가 없으면 0
     */
    getWorkingLevel2() {
        //+ quadtile업데이트가 많으므로  난이도를 낮춘다.
        if (defined(this._tileProcess))
            return this._tileProcess.getWorkingCount();

        return 0;
    }

    /**
     * 이 고도 레이어에서 처리 중인 타일 작업 수를 getWorkingLevel2()와 같은 값으로 반환합니다.
     *
     * @override
     *
     * @returns {number} 이 레이어의 진행 타일 작업 수이며 처리기가 없으면 0
     */
    getWorkingLevel3() {
        return this.getWorkingLevel2();
    }

    /**
     * 하위 클래스가 타일 고도를 만들기 전에 공통 선행 조건을 검사합니다. <br>
     * 검사만 수행하며 고도를 직접 만들지는 않습니다. <br>
     * 조건을 만족하지 못하면 필요한 경우 타일 작업 상태를 초기화하고 opt.work에 실패 사유를 전달합니다.
     *
     * @override
     *
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 대상 타일
     * @param {U3dHeightWorkOption} [opt={}] 작업 옵션
     * @returns {boolean | Promise<boolean>} 검사 결과. false면 타일 고도 생성 불가능
     */
    createHeight(tile, opt = /** @type {U3dHeightWorkOption} */({})) {
        const {work} = opt;
        const _tile = /** @type {import('@U3dQuadTile').U3dQuadTile} */(tile);

        if (!defined(tile))
            return false;

        if (!defined(_tile._mesh)) {
            work?.setMsg('Not Create Mesh');
            return false;
        }

        if (!defined(_tile._drawArg))
            return false;

        if (_tile._disposed) {
            work?.setMsg('Tile Dispose');
            this.resetStateTile(tile);
            return false;
        }

        if (this._visible === false) {
            work?.setMsg('Tile visible false');
            this.resetStateTile(tile);
            return false;
        }

        const level = _tile._rlevel;
        if (level < this._minlevel) {
            work?.setMsg('Tile Level is Low');
            this.resetStateTile(tile);
            return false;
        }

        const res = this.intersects(_tile._rectangle, level);
        if (res === false) {
            work?.setMsg('Not intersect Rect');
            this.resetStateTile(tile);
            return false;
        }

        if ((this.getStateTile(tile) ?? 0) >= UDEF.TILE_STATE._loading) {
            work?.setMsg('Tile already Loading');
            return false;
        }

        return true;
    }

    /**
     * 상위 레이어의 자원을 해제한 뒤, 이 레이어가 들고 있던 고도 자료 캐시 참조를 끊고 해제 완료 상태로 표시합니다.
     *
     * @override
     *
     * @returns {Promise<boolean>} 상위 레이어의 처분 완료 결과
     */
    dispose() {
        this.#editAppliedStates = new WeakMap();
        const result = U3dLayer.prototype.dispose.call(this);
        this._cache = undefined;
        this._disposed = true;
        return result;
    }

    /**
     * 두 DEM 고도 값의 차이가 2500을 초과하면 앞 값을 선택하고 경고를 출력합니다. <br>
     * 디버그 모드에서는 뒤 값의 위치를 표시하는 POI도 앱에 추가합니다.
     *
     * @param {number} frontBuf 비교 기준인 앞 고도 값
     * @param {number} backBuf 차이가 2500 이하일 때 사용할 뒤 고도 값
     * @param {import('@U3dQuadTile').U3dQuadTile} tile 경고의 타일 식별자와 디버그 표시 위치를 제공하는 타일
     * @param {number} x 디버그 표시 위치를 계산할 가로 표본 인덱스(0 기반)
     * @param {number} y 디버그 표시 위치를 계산할 세로 표본 인덱스(0 기반)
     * @returns {number} 두 값의 절대 차이가 2500을 초과하면 frontBuf, 그 외에는 backBuf
     */
    checkDEMBufValidation(frontBuf, backBuf, tile, x, y) {
        const _tile = /** @type {import('@U3dQuadTile').U3dQuadTile} */(tile);
        if (Math.abs(frontBuf - backBuf) > 2500) {
            console.warn(`The difference between the two buffers is more than 2500. Replaces the back buffer with the front buffer for stabilization. \n
            front buffer is ${frontBuf}  back buffer is ${backBuf}. Replaces ${backBuf} -> ${frontBuf} \n
            The number of the tile where the problem occurred is ${_tile._key}, index is x : ${x}, y: ${y}`)

            if (this._isDeBug) {
                const rect3d = /** @type {import('@UGeoRect').UGeoRect} */(_tile._rectangle3d);
                const ptLeftBottom = rect3d.ptLeftBottom;
                const perTileWidth = rect3d.nWidth / 64;

                const resultWordX = ptLeftBottom.x + (x * perTileWidth);
                const resultY = ptLeftBottom.y - (y * perTileWidth);

                const poi = new U3dPOI({
                    position: /** @type {import('three').Vector3} */({x: resultWordX, y: resultY, z: backBuf}),
                    label: _tile._key,
                });
                /** @type {import('@U3dApp').U3dApp} */(this._app).addPOI(poi);
            }
            return frontBuf;
        }
        return backBuf;
    }

    /**
     * 고도 원본과 함께 제공된 표면 방향이 있으면 하위 레이어가 연결합니다.
     * 기본 레이어와 파생 고도는 원본 방향 없이 기존 법선 계산 정책을 따릅니다.
     *
     * @param {ArrayLike<number>} ioBuf 실제 적용한 표본 배열
     * @param {U3dHeightTileHeader | undefined} header 고도 복원에 사용한 정보
     * @returns {UTerrainNormalSource | undefined} 현재 고도와 일치하는 방향 조회기 또는 undefined
     *
     * @ignore
     */
    _getSurfaceNormalSource(ioBuf, header) {
        return undefined;
    }
}

/**
 * 메시와 고도 원본이 편집에 필요한 속성·선택 자료를 공유하는지 확인합니다. <br>
 * 타일 메시의 지오메트리는 별도 객체이며 change()로 원본의 속성을 연결합니다.
 *
 * @param {import('@U3dQuadTile').U3dQuadTile} tile 공유 상태를 확인할 타일
 * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 고도 원본 격자
 * @returns {boolean} 편집 결과와 보호 표시를 같은 자료에서 조회하는지 여부
 */
function hasSharedHeightGeometry(tile, geometry) {
    const displayed = /** @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry | undefined} */ (tile.getMesh()?.geometry);
    return !!displayed && displayed.attributes.position === geometry.attributes.position
        && displayed.attributes.normal === geometry.attributes.normal && displayed.index === geometry.index
        && displayed.editedVertexMask === geometry.editedVertexMask
        && displayed.getCustomBox?.() === geometry.getCustomBox();
}

export {U3dHeightLayer};
