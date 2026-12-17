//@ts-check
import {
    Box3,
    BufferAttribute,
    BufferGeometry,
    DoubleSide,
    ExtrudeGeometry,
    LoadingManager,
    Mesh,
    MeshBasicMaterial,
    Raycaster,
    Shape,
    Vector3,
} from 'three';
import {defined} from "@util/defined";
import {defaultValue} from "@util/defaultValue";
import {Guid} from "@util/Guid";
import {UMercator} from "@union3d/math/UMercator";
import {UMathEngine} from "@union3d/math/UMathEngine";
import {__GError__, U3dMessage} from "@U3dMessage";
import {deferredPromise} from "@util/deferredPromise";
import {UAbortError} from '@union3d/error/UAbortError';
import {UDefaultSource} from "@union3d/source/UDefaultSource";
import {UTextureLoader} from "@union3d/core/loader/UTextureLoader";
import {UGPoint} from "@union3d/math/UGPoint";
import {UCanvasTexture} from "@union3d/core/texture/UCanvasTexture";
import {UDEF} from "@union3d/core/UDEF";
import {U3dEvent} from "@union3d/event/U3dEvent";
import {UMesh} from "@union3d/core/mesh/UMesh";
import {ol} from '@union3d/lib/ol/ol-debug.js';
import {UBox3} from '@union3d/core/UBox3';
import {normalizeOptionKeys} from '@union3d/util/normalizeOptionKeys';
import {INTERNAL} from '@union3d/analy/CustomLand.internal';

/** @type {{ jsts: any }} */
const __UNION3D__ = (/** @type {any} */ (globalThis))['__UNION3D__'];
/** @type {function(any, string, string): void} */
const __GInfo__ = (/** @type {any} */ (globalThis))['__GInfo__'];

const mercator = new UMercator();
const OL_SIZE = 256;
// 기본 브러시의 경계 픽셀과 반영 지연을 유지하며 GPU 미리보기를 따로 검수할 수 있게 합니다.
const GPU_BRUSH_PREVIEW_ENABLED = new URLSearchParams(globalThis.location?.search).get('terrainBrushGpuPreview') === '1';
/** @type {WeakMap<import('@U3dLayer').U3dLayer, CustomLandTexturePresentation>} */
const TERRAIN_TEXTURE_PRESENTATION = new WeakMap();
/** @type {WeakMap<import('three').Texture, CustomLandTileComposite>} */
const COMPOSITE_TEXTURES = new WeakMap();
/** @type {WeakMap<HTMLCanvasElement, CustomLandCommittedBrushBackground>} */
const COMMITTED_TERRAIN_BACKGROUNDS = new WeakMap();
/** @type {WeakMap<import('@U3dLayer').U3dLayer, number>} */
const COMMITTED_TERRAIN_TILE_REVISIONS = new WeakMap();
/** @type {WeakMap<import('@U3dLayer').U3dLayer, Set<CustomLand>>} */
const TERRAIN_TEXTURE_PREVIEW_OWNERS = new WeakMap();
/**
 * @type {WeakMap<import('three').Texture, {
 *     owner: CustomLand, renderer: import('three').WebGLRenderer, tile: ReturnType<typeof import('@union3d/analy/CustomLand.internal').INTERNAL.createTerrainBrushGpuTile> | null,
 *     border: ReturnType<typeof import('@union3d/analy/CustomLand.internal').INTERNAL.createTerrainBrushGpuBorder>, pending: Array<CustomLandTerrainTextureShape> | null,
 *     bounds: Array<number>,
 *     base: ImageBitmap, land: ImageBitmap, baseVersion: number, landVersion: number,
 *     version: number, release: () => void, finish: () => void
 * }>}
 */
const GPU_BRUSH_PREVIEWS = new WeakMap();
const DEFAULT_DATA_LEVEL = 17;
const DOWN_VEC = new Vector3(0, 0, -1);
const originVec3 = new Vector3(0, 0, 0);
const downRaycaster = new Raycaster();
const GEOMETRY_FACTORY = new __UNION3D__.jsts.geom.GeometryFactory();

/**
 * @param {import('@U3dLayer').U3dLayer} layer 영상 레이어
 * @param {import('@UGroup').UGroup} group 실제 표시 그룹
 * @param {import('three').Object3D} tile 레이어가 표시하는 객체
 * @returns {boolean} 타일이 현재 표시 대상인지 여부
 */
function isTerrainTextureTileVisible(layer, group, tile) {
    // childadded는 그룹의 별도 등록 목록보다 먼저 전달되므로 실제 부모를 확인합니다.
    return layer.getVisible() !== false && group.visible && tile.visible && tile.parent === group
        && (!(tile instanceof UMesh) || !tile._disposed);
}

/**
 * @param {CustomLandTexturePresentation} presentation 영상 레이어의 대기 상태
 * @param {ReadonlyArray<UTerrainBounds>} dirty 합성을 기다리는 월드 영역
 */
function recordTerrainTextureChanges(presentation, dirty) {
    const bounds = presentation.bounds ??= {...dirty[0]};
    for (const region of dirty) {
        bounds.minX = Math.min(bounds.minX, region.minX);
        bounds.minY = Math.min(bounds.minY, region.minY);
        bounds.maxX = Math.max(bounds.maxX, region.maxX);
        bounds.maxY = Math.max(bounds.maxY, region.maxY);
    }
    presentation.revision++;
}

/**
 * 원본 영상이나 타일 매핑이 바뀌면 기존 합성 바탕을 사용하지 않습니다.
 *
 * @param {CustomLandCommittedBrushBackground} background 확인할 확정 바탕
 * @param {import('three').Texture} baseTexture 현재 타일 원본 텍스처
 * @param {{bounds: Array<number>, level: number}} mapping 현재 타일의 월드 경계와 레벨
 * @returns {boolean} 이전 합성과 같은 원본 및 타일인지 여부
 */
function matchesCommittedTerrainTile(background, baseTexture, {bounds, level}) {
    const base = /** @type {ImageBitmap & {_imageFlipY?: boolean}} */ (baseTexture.image);
    return background.baseTexture === baseTexture && background.base === base && base.width > 0 && base.height > 0
        && background.baseVersion === baseTexture.version && background.baseSourceVersion === baseTexture.source.version
        && background.baseFlipped === !!base._imageFlipY && background.level === level
        && bounds.every((value, axis) => value === background.bounds[axis]);
}

/**
 * `편집지형`(CustomLand) 관련 클래스 <br>
 * 사용자가 편집한 지형을 나타내는 Object입니다.
 * @group analysis
 *
 * @example
 * let newLand = new CustomLand({
 *     id : '1',
 *     height : 50,
 *     inclineEdit : true,
 *     inclineRate : 10,
 *     geoVertex : [
 *         {x: 126.93775278049368, y: 37.51998524183169, z: 15},
 *         {x: 126.93794142670335, y: 37.51872412274371, z: 15.728418477226512},
 *         {x: 126.94001653500996, y: 37.51982849372652, z: 15}
 *     ]
 * });
 * @see UAnalyCustomLand
 */
class CustomLand {
    /**
     * @type {Array<string>}
     * @ignore
     */
    static OPT_KEYS = ['id', 'name', 'drawArg', 'height', 'vertex', 'geoVertex', 'geoCoordinates', 'textureGeoVertex', 'oriVertex',
        'box', 'center', 'geoCenter', 'url', 'heightScale', 'heightOffset', 'unitHeight', 'dataLevel', 'dataLayer',
        'fixedResolution', 'insideError', 'inclineRate', 'inclineEdit', 'useTexture', 'textureUrl', 'deferActivation',
        'inclineVertex', 'inclineGeoVertex', 'inclineBox', 'insideIncline', 'insidePrecision', 'inclineBevelThickness',
        'inclineBevelSize', 'drawGeoVertex'];
    /** @type {string | null} */ _terrainEditId = null;
    /** @type {number} */ _terrainEditVersion = 0;
    /** @type {null | function(CustomLandCO): void} */ _terrainParameterSetter = null;
    /** @type {boolean} */ _resourcesActivated = false;
    /** @type {Promise<void>} */ _terrainApplied = Promise.resolve();
    /** @type {OLFeature | undefined} */ _terrainFeature;
    /** @type {Readonly<CustomLandEditDefinition> | null} */ #editDefinition = null;
    /** @type {UTerrainEditRecord | null} */ #terrainTextureRecord = null;
    /** @type {CustomLandTerrainTextureIndex | null} */ #terrainTextureIndex = null;
    /** @type {Array<UTerrainBounds>} */ #terrainTextureDirty = [];
    /** @type {number | null} */ #terrainTextureFrame = null;
    /** @type {boolean} */ #terrainTexturePreview = false;
    /** @type {boolean} */ #terrainTextureStrokePreview = false;
    /** @type {Map<import('three').Mesh, import('@U3dLayer').U3dLayer>} */ #terrainTexturePreviewTiles = new Map();
    /** @type {WeakMap<import('three').Mesh, CustomLandBrushPreviewBackground> | null} */ #terrainTexturePreviewBases = null;
    /** @type {boolean} */ #terrainBrushPreview = false;
    /** @type {Set<import('three').Texture>} */ #terrainGpuTextures = new Set();
    /** @type {Set<import('@U3dLayer').U3dLayer>} */ #textureLayers = new Set();
    /** @type {Array<GeoPosition>} */ #geoVertex;
    /** @type {number} */ beforeVolume;
    /** @type {number} */ volume;
    /** @type {number} */ cutVolume;
    /** @type {number} */ fillVolume;
    /** @type {number} */ inclineBeforeVolume;
    /** @type {number} */ inclineVolume;
    /** @type {import('three').Mesh | undefined} */ _inclineMesh;
    /** @type {Array<GeoPosition>} */ _drawGeoVertex;
    /** @type {Array<DemTile>} */ tiles;
    /** @type {{contains: (point: object) => boolean, setSRID: (srid: number) => void} | undefined} */ geometry; //+ jsts polygon
    /** @type {{contains: (point: object) => boolean, setSRID: (srid: number) => void} | undefined} */ inclineGeometry; //+ jsts polygon

    /**
     * geoCoordinates로 들어온 위경도 좌표를 geoVertex로 정리합니다.
     *
     * @template {CustomLandCO | UTerrainMetadata | undefined} T
     * @param {T} options 편집 옵션 또는 저장된 옵션
     * @returns {T} 두 키가 모두 있으면 geoVertex를 사용하는 옵션
     * @ignore
     */
    static _normalizeGeoVertexOptions(options) {
        if (!options || typeof options !== 'object' || !('geoCoordinates' in options)) return options;
        const {geoCoordinates, ...rest} = options;
        return /** @type {T} */ ({...rest, geoVertex: options.geoVertex === undefined ? geoCoordinates : options.geoVertex});
    }

    /**
     * @param {CustomLandCO} options 도형과 경계가 준비된 편집 지형 옵션
     * @param {CustomLandCO} [legacyInput] 준비 과정에서 외곽선이 바뀌기 전의 기존 편집 입력
     */
    constructor(options, legacyInput) {
        options = normalizeOptionKeys(options, new.target);
        options = CustomLand._normalizeGeoVertexOptions(options);
        this.uuid = Guid();
        this.id = defaultValue(options.id, Guid());
        this.name = defaultValue(options.name, this.id);
        this.drawArg = defaultValue(options.drawArg, undefined);
        this.height = defaultValue(parseFloat(String(options.height)), 0);  //미터 단위
        //this.Uheight = defaultValue(parseFloat(options.Uheight), 0);
        this.vertex = defaultValue(options.vertex, []);
        this.#geoVertex = defaultValue(options.geoVertex, []);
        this.textureGeoVertex = defaultValue(options.textureGeoVertex, []);
        this.oriVertex = defaultValue(options.oriVertex, undefined);
        this.box = defaultValue(options.box, undefined);
        this.center = defaultValue(options.center, undefined);
        this.geoCenter = defaultValue(options.geoCenter, undefined);
        this.url = defaultValue(options.url, undefined);
        this.heightScale = defaultValue(options.heightScale, 1.0);
        this.heightOffset = defaultValue(options.heightOffset, 0.0);
        this.unitHeight = defaultValue(options.unitHeight, 2);
        this.dataLevel = defaultValue(options.dataLevel, DEFAULT_DATA_LEVEL);
        this.dataLayer = defaultValue(options.dataLayer, undefined);
        if (this.box) this.box.geoVertex = this.vertex;

        this.fixedResolution = defaultValue(options.fixedResolution, null); //미터단위
        /** @type {Array<DemTile>} */
        this.tiles = [];
        this.tileMap = new Map();

        if (!this.center && this.box && this.box._center) {
            this.center = this.box._center;
        }

        this.beforeVolume = 0;
        this.volume = 0;
        this.cutVolume = 0;
        this.fillVolume = 0;
        this.containShellCount = 0;
        this.averageHeight = 0;
        this.minHeight = 0;
        this.maxHeight = 0;

        this.insideError = options.insideError ?? false;
        this.inclineBeforeVolume = 0;
        this.inclineVolume = 0;
        this.inclineShellCount = 0;

        this.geometry = undefined;
        this.inclineGeometry = undefined;
        this.test = 0;

        this.state = 'none';
        // 체적 계산은 getVolume()을 처음 호출할 때 시작합니다.
        // 객체 자체를 thenable로 만들지 않아 완료값으로 this를 안전하게 전달합니다.
        /** @type {DeferredPromise<this> | undefined} */
        this._volumePromise = undefined;
        this._classtype = 'CustomLand';
        this._inclineRate = defaultValue(options.inclineRate, 1);
        this._inclineEdit = defaultValue(options.inclineEdit, false);
        this._inclineVertex = defaultValue(options.inclineVertex, undefined);
        this._inclineGeoVertex = defaultValue(options.inclineGeoVertex, undefined);
        this._inclineBox = defaultValue(options.inclineBox, undefined);
        this._insideIncline = defaultValue(options.insideIncline, false);
        this._insidePrecision = defaultValue(options.insidePrecision, undefined);
        this._inclineBevelThickness = defaultValue(options.inclineBevelThickness, this.height); //미터 단위
        this._inclineBevelSize = defaultValue(options.inclineBevelSize, this.height * this._inclineRate); //미터 단위
        this._drawGeoVertex = defaultValue(options.drawGeoVertex, []);

        this._inclineMesh = undefined;
        if (this._inclineEdit) {
            ////////////////////////////////////////
            try {
                let shape = new Shape();
                for (let i = 0; i < this.vertex.length; i++) {
                    if (i === 0) {
                        shape.moveTo(this.vertex[i].x, this.vertex[i].y);
                    } else {
                        shape.lineTo(this.vertex[i].x, this.vertex[i].y);
                    }
                }
                shape.lineTo(this.vertex[0].x, this.vertex[0].y);
                const googleScale = 1/UMathEngine.getRealScaleAtGoogle(this.center);
                let extrudeOption = {
                    steps: 2,
                    depth: 0, // 높이
                    bevelEnabled: true,
                    bevelThickness: this._inclineBevelThickness * googleScale,
                    bevelSize: this._inclineBevelSize * googleScale,
                    bevelOffset: 0,
                    bevelSegments: 1
                };
                let extGeometry = new ExtrudeGeometry(shape, extrudeOption);
                let materialOption = {
                    side: DoubleSide,
                    // metalness: 0,
                    // roughness: 1,
                    transparent: true,
                    color: 0xfff00
                };
                let material = new MeshBasicMaterial(materialOption);
                /** @type {import('three').Mesh & Partial<{_boundingBox: import('three').Box3}>} */ let re_mesh = new Mesh(extGeometry, material);
                re_mesh.geometry.computeBoundingBox();
                let centroid = new Vector3();
                const bbox = /** @type {import('three').Box3} */(re_mesh.geometry.boundingBox);
                centroid.addVectors(bbox.min, bbox.max).divideScalar(2);
                re_mesh.geometry.center();
                re_mesh._boundingBox = new Box3().setFromObject(re_mesh);
                re_mesh.position.x = centroid.x;
                re_mesh.position.y = centroid.y;
                re_mesh.position.z = centroid.z - ((this._inclineBevelThickness - this.height) * googleScale) ;
                re_mesh.updateMatrix();
                re_mesh.updateMatrixWorld();
                this._inclineMesh = re_mesh;
                if (this._inclineBox) {
                    this._inclineBox.geoVertex = this._inclineVertex;
                }
            } catch (e) {
                U3dMessage.error(this._classtype, U3dMessage.CNT.ANALY.CUSTOMLAND1, '0257496');
            }
        }

        this._useTexture = defaultValue(options.useTexture, true);
        this._textureUrl = defaultValue(options.textureUrl, CustomLand.textureDefaultUrl);
        /** @type {import('@union3d/core/loader/UTextureLoader').UTextureLoader | undefined} */
        this._textureLoader = undefined;
        /** @type {import('three').Texture | undefined} */
        this._texture = undefined;
        /** @type {DeferredPromise<void> | undefined} */
        this._textureReady = undefined;
        this._disposed = false;
        this.#prepareEditDefinition(legacyInput);
        if (options.deferActivation !== true) this._activateResources();
    }

    /**
     * 지정한 편집 영역의 텍스처를 취득하고 이미지 레이어에 연결합니다.
     *
     * @ignore
     */
    _activateResources() {
        if (this._disposed || this._resourcesActivated) return;
        this._resourcesActivated = true;
        if (this._useTexture) {
            const self = this;
            const startedStroke = self.#terrainTextureStrokePreview ? self.#terrainTextureRecord : null;
            self._textureReady = deferredPromise();
            if (CustomLand.textureCache.has(self._textureUrl)) {
                const textureCache = CustomLand.textureCache.get(self._textureUrl);
                self._texture = textureCache.texture;
                textureCache.count++;
                self._textureReady?.resolve();
            } else {
                self._textureLoader = new UTextureLoader();
                const url = self._textureUrl === CustomLand.textureDefaultUrl ? UDefaultSource.CUSTOM_LAND_IMAGE : self._textureUrl;
                self._textureLoader.load(url, function (/** @type {import('three').Texture} */ texture) {
                    const current = CustomLand.textureCache.get(self._textureUrl);
                    if (self._disposed) {
                        if (texture !== current?.texture) texture.dispose();
                        return;
                    }
                    if (current) {
                        if (texture !== current.texture) texture.dispose();
                        self._texture = current.texture;
                        current.count++;
                    } else {
                        self._texture = texture;
                        CustomLand.textureCache.set(self._textureUrl, {texture, count: 1});
                    }

                    self._textureReady?.resolve();
                }, undefined, function () {
                    self._textureReady?.reject();
                });
            }

            self._textureReady?.then(() => {
                if (self._disposed) return;

                const layers = self.drawArg._app.getInstanceImageLayers();
                const loadedRecord = self.#terrainTextureRecord;
                const stroke = startedStroke && loadedRecord?.editId === startedStroke.editId
                    && loadedRecord.operation.kind === startedStroke.operation.kind
                    && loadedRecord.region?.kind === startedStroke.region?.kind ? loadedRecord : null;
                const finishStroke = stroke !== null && !self.#terrainTexturePreview;
                for (let layer of layers) {
                    /**
                     * @param {import('three').Mesh | import('@union3d/core/mesh/UMesh').UMesh} tile 불러온 영상 타일
                     * @param {boolean} [originalChanged=false] 원본 영상 로드 이벤트로 갱신하는지 여부
                     */
                    const changeTileTexture = (tile, originalChanged = false) => {
                        const mesh = /** @type {import('three').Mesh} */ ((/** @type {any} */ (tile)).data || tile);
                        if (originalChanged) {
                            for (const owner of TERRAIN_TEXTURE_PREVIEW_OWNERS.get(layer) ?? []) owner.#terrainTexturePreviewBases?.delete(mesh);
                            const material = /** @type {CustomLandTextureMaterial} */ (mesh.material);
                            const output = material?.map && self.#getCompositeContext(material.map, material);
                            if (output) COMMITTED_TERRAIN_BACKGROUNDS.delete(output.canvas);
                        }
                        const record = self.#terrainTextureRecord;
                        if (!self.#terrainTextureStrokePreview || !record
                            || !self.#terrainTextureIndex || !self.isUseTexture()) {
                            self.changeTexture(tile);
                            return;
                        }
                        const geometry = /** @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} */ (mesh.geometry);
                        if (!geometry || !self.isInclude(geometry)) return;
                        const presentation = TERRAIN_TEXTURE_PRESENTATION.get(layer);
                        if (presentation && !isTerrainTextureTileVisible(layer, presentation.group, tile)) {
                            // 같은 타일의 원본이 바뀌면 이전에 처리한 표시 버전을 적용할 수 없습니다.
                            presentation.applied.delete(tile);
                            if (!presentation.bounds) recordTerrainTextureChanges(presentation, [record.bounds]);
                            return;
                        }
                        self.changeTexture(tile);
                        const mapping = self.#getTileTextureMapping(mesh);
                        if (mapping && INTERNAL.queryTerrainTextureShapes(self.#terrainTextureIndex, mapping.bounds).length) {
                            // 먼저 로드된 합성 텍스처가 없어도 이 타일의 바탕을 획 확정 때 준비합니다.
                            self.#terrainTexturePreviewTiles.set(mesh, layer);
                        }
                    };
                    /** @param {import('three').Mesh | {data: import('three').Object3D}} event 원본 영상 로드 이벤트 또는 직접 전달한 타일 */
                    const onTileImageLoaded = event => {
                        const tile = event instanceof Mesh ? event : event.data;
                        if (tile instanceof Mesh) changeTileTexture(tile, true);
                    };
                    layer.addEventListener(U3dEvent.IMAGE.LOADED, onTileImageLoaded, false, self.getUid());
                    self.#textureLayers.add(layer);
                    const bounds = self.#terrainTextureRecord?.bounds ?? null;
                    INTERNAL.setTerrainTextureOwner(layer, self, bounds, self.#terrainTexturePreview);
                    self.#invalidateTerrainTexturePreviewBases(layer, bounds);
                    if (!self.#terrainTexturePreview) {
                        const rectangles = loadedRecord?.region?.kind === 'rectangles' ? self.#terrainTextureIndex ?? undefined : undefined;
                        const keepStrokeBase = !!rectangles && finishStroke && INTERNAL.canAppendTerrainTexturePreview(layer, self, false);
                        self.#invalidateCommittedTerrainTiles(layer, bounds, undefined, keepStrokeBase, rectangles);
                    }
                    self.#watchTerrainTexturePresentation(layer);
                    if (stroke && TERRAIN_TEXTURE_PRESENTATION.has(layer)) continue;
                    for (const key of layer.getCacheKeys()) {
                        const object = layer.getCacheByKey(key);
                        if (object instanceof UMesh || object instanceof Mesh) {
                            changeTileTexture(object);
                        }
                    }
                }
                if (stroke) {
                    if (stroke.region?.kind === 'rectangles') {
                        // 영상이 아직 준비되지 않았던 타일에는 그동안 받은 사각형을 모두 적용합니다.
                        self.#terrainTextureDirty.length = 0;
                        for (const rectangle of stroke.region.rectangles) self.#terrainTextureDirty.push(rectangle);
                    } else self.#terrainTextureDirty.push(stroke.bounds);
                    try {
                        self.#flushTerrainTexture(undefined, finishStroke);
                        if (finishStroke) self.#finishTerrainTextureBackgrounds();
                    } finally {
                        if (finishStroke) {
                            self.#releaseTerrainTexturePreviewBases();
                            self.#terrainTexturePreviewTiles.clear();
                        }
                    }
                }
                self.drawArg._app.changeUpdate();
            }).catch(() => {
                if (self._disposed) return;
                U3dMessage.error(self._classtype, U3dMessage.CNT.IMAGE.ERROR_LOAD_TEXTURE, '7379742');
                self._useTexture = false;
                for (const layer of self.#textureLayers) {
                    const bounds = self.#terrainTextureRecord?.bounds ?? null;
                    self.#invalidateTerrainTexturePreviewBases(layer, bounds);
                    if (!self.#terrainTexturePreview) self.#invalidateCommittedTerrainTiles(layer, bounds);
                }
            });
        }

    }

    /**
     * 공통 편집의 현재 영역을 텍스처 합성에 연결합니다.
     * 텍스처 적용 영역이 바뀐 타일의 변경 픽셀을 원본에서 다시 합성합니다.
     *
     * @param {UTerrainEditRecord} record 사각형 묶음 또는 브러시 편집 정의
     * @param {number | null} [appendFrom=null] 편집기가 확인한 추가 사각형의 시작 순번
     * @param {ReadonlyArray<UTerrainBounds>} [directRectangles] 직접 편집에서 새로 들어온 사각형
     * @param {boolean} [preview=false] 확정 전 편집인지 여부
     * @param {{from: number, previous: UTerrainEditRecord} | null} [brushAppend=null] 첫 변경 후보 브러시 표본 순번과 앞부분 재사용의 기준이 되는 이전 정의
     * @ignore
     */
    _setTerrainTextureRecord(record, appendFrom = null, directRectangles, preview = false, brushAppend = null) {
        if (this._disposed) return;
        const previous = this.#terrainTextureRecord;
        const hadConfirmedRecord = previous !== null && !this.#terrainTexturePreview;
        const brush = record.operation.kind === 'brush';
        const rectangles = record.region?.kind === 'rectangles' && record.operation.kind === 'setHeight';
        const previousStroke = this.#terrainTextureStrokePreview && previous?.editId === record.editId
            && previous.operation.kind === record.operation.kind && previous.region?.kind === record.region?.kind;
        const finishStroke = previousStroke && !preview && (brush || rectangles);
        const strokePreview = preview && (brush || (rectangles && (previousStroke || directRectangles !== undefined)));
        if (!finishStroke && (!strokePreview || !previousStroke)) {
            this.#releaseTerrainTexturePreviewBases();
            this.#terrainTexturePreviewTiles.clear();
        }
        // 연속된 브러시 입력은 편집기가 보장한 앞부분의 도형 인덱스를 재사용합니다.
        const brushAppendFrom = brushAppend && brushAppend.previous === previous ? brushAppend.from : null;
        const {index, changedBounds, brushAdditions, rectangleChanges} = INTERNAL.updateTerrainTextureIndex(
            this.#terrainTextureIndex, previous, record, appendFrom, directRectangles, brushAppendFrom);
        this.#terrainTextureRecord = record;
        this.#terrainTextureIndex = index;
        this.#terrainTexturePreview = preview;
        this.#terrainTextureStrokePreview = strokePreview;
        this.#terrainBrushPreview = GPU_BRUSH_PREVIEW_ENABLED && preview && brush;
        const rectangleFootprint = rectangles ? (finishStroke ? index : rectangleChanges) : undefined;
        for (const layer of this.#textureLayers) {
            const bounds = previous?.bounds ?? record.bounds;
            // 미리보기 등록을 바꾸기 전에 현재 획을 바탕 뒤에 추가할 수 있는지 확인합니다.
            const keepStrokeBase = finishStroke && INTERNAL.canAppendTerrainTexturePreview(layer, this);
            INTERNAL.setTerrainTextureOwner(layer, this, record.bounds, preview);
            this.#invalidateTerrainTexturePreviewBases(layer, bounds, record.bounds);
            if (!preview || hadConfirmedRecord) {
                this.#invalidateCommittedTerrainTiles(layer, bounds, record.bounds, keepStrokeBase, rectangleFootprint);
            }
        }
        if (this._texture && changedBounds) {
            const changed = rectangleChanges ?? (strokePreview && rectangles ? directRectangles : undefined);
            if (changed) {
                for (const area of changed) this.#terrainTextureDirty.push(area);
            } else this.#terrainTextureDirty.push(changedBounds);
        }
        if (!this.#terrainBrushPreview && this.#terrainGpuTextures.size) {
            // CPU 캔버스에 없는 미리보기 내부 픽셀은 입력이 같아도 확정 경로에서 다시 합성합니다.
            if (!changedBounds && record.operation.kind === 'brush') {
                for (const texture of this.#terrainGpuTextures) GPU_BRUSH_PREVIEWS.get(texture)?.finish();
                this.drawArg._app.changeUpdate();
            } else {
                for (const texture of this.#terrainGpuTextures) GPU_BRUSH_PREVIEWS.get(texture)?.release();
                if (this._texture) this.#terrainTextureDirty.push(record.bounds);
            }
        }
        if (finishStroke || !directRectangles || typeof globalThis.requestAnimationFrame !== 'function') {
            if (this.#terrainTextureFrame !== null) {
                globalThis.cancelAnimationFrame?.(this.#terrainTextureFrame);
                this.#terrainTextureFrame = null;
            }
            try {
                this.#flushTerrainTexture(this.#terrainTextureDirty.length === 1 ? brushAdditions : undefined, finishStroke);
                if (finishStroke) this.#finishTerrainTextureBackgrounds();
            } finally {
                if (finishStroke) {
                    this.#releaseTerrainTexturePreviewBases();
                    this.#terrainTexturePreviewTiles.clear();
                }
            }
        } else if (this.#terrainTextureDirty.length && this.#terrainTextureFrame === null) {
            // 한 프레임에 같은 영상 타일을 여러 입력이 건드려도 캔버스는 한 번만 다시 합성합니다.
            this.#terrainTextureFrame = globalThis.requestAnimationFrame(() => {
                this.#terrainTextureFrame = null;
                try { this.#flushTerrainTexture(); }
                catch (error) { __GError__(this, `편집지형 타일 텍스처 재합성 실패: ${String(error)}`); }
            });
        }
    }

    /**
     * 표시를 기다리는 변경 범위와 겹치는 타일만 합성합니다.
     *
     * @param {ReadonlyArray<CustomLandTerrainTextureShape>} [brushAdditions] 이번 갱신에서 추가된 브러시 원
     * @param {boolean} [finishStroke=false] 미리보기에서 확정으로 넘어가는 같은 획인지 여부
     */
    #flushTerrainTexture(brushAdditions, finishStroke = false) {
        if (!this.#terrainTextureDirty.length || !this._texture || this._disposed) return;
        const dirty = this.#terrainTextureDirty.splice(0);
        const drawArg = this.drawArg, app = drawArg._app;
        const rectangleEdit = this.#terrainTextureRecord?.region?.kind === 'rectangles';
        const usePresentation = this.#terrainTextureStrokePreview || finishStroke || rectangleEdit;
        const tiles = usePresentation && typeof drawArg._searchTerrainTiles === 'function'
            ? new Set(dirty.flatMap(bounds => drawArg._searchTerrainTiles(bounds))) : null;
        let refreshed = false;
        for (const layer of app.getInstanceImageLayers()) {
            const presentation = usePresentation ? TERRAIN_TEXTURE_PRESENTATION.get(layer) : undefined;
            if (presentation) recordTerrainTextureChanges(presentation, dirty);
            const candidates = presentation?.group.children ?? layer.getCacheKeys();
            for (const candidate of candidates) {
                const object = typeof candidate === 'string' ? layer.getCacheByKey(candidate) : candidate;
                if (!(object instanceof UMesh || object instanceof Mesh)) continue;
                if (presentation && !isTerrainTextureTileVisible(layer, presentation.group, object)) continue;
                const tile = usePresentation && object instanceof UMesh ? object.getTile() : undefined;
                // LOD 전환 중 공간 인덱스에서 빠진 채 화면에 남은 메시도 실제 격자로 판정합니다.
                if (tiles && tile && !tiles.has(tile) && drawArg.getTile(tile.getKey()) === tile) continue;
                const mesh = /** @type {import('three').Mesh} */ ((/** @type {any} */ (object)).data || object);
                if (presentation && !mesh.userData.tileinfo?.rectangle) continue;
                const geometry = /** @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} */ (mesh.geometry);
                if (!geometry) continue;
                const regions = rectangleEdit ? dirty.filter(bounds => INTERNAL.intersectsTerrainTexture(geometry, bounds)) : dirty;
                if (rectangleEdit ? regions.length === 0 : !dirty.some(bounds => INTERNAL.intersectsTerrainTexture(geometry, bounds))) continue;

                if (!this.#refreshTileTextureRegion(mesh, layer, geometry, regions, brushAdditions, finishStroke)) {
                    if (!this.#restoreTileTexture(mesh, layer)) this.changeTexture(mesh);
                    if (this.#terrainTextureStrokePreview) this.#terrainTexturePreviewTiles.set(mesh, layer);
                }
                if (finishStroke) this.#terrainTexturePreviewTiles.set(mesh, layer);
                presentation?.applied.set(object, presentation.revision);
                refreshed = true;
            }
        }
        if (refreshed) app.changeUpdate();
    }

    /**
     * @param {import('@U3dLayer').U3dLayer} layer 편집 텍스처를 사용하는 영상 레이어
     */
    #watchTerrainTexturePresentation(layer) {
        const group = layer.getGroup?.();
        if (typeof group?.addEventListener !== 'function') return;
        let presentation = TERRAIN_TEXTURE_PRESENTATION.get(layer);
        if (!presentation) {
            /** @type {CustomLandTexturePresentation} */
            const state = {group, owners: new Set(), bounds: null, revision: 0, applied: new WeakMap(), onTileAdded: ({child}) => {
                const {bounds, revision} = state;
                if (!bounds || state.applied.get(child) === revision || !isTerrainTextureTileVisible(layer, group, child)) return;
                const mesh = /** @type {import('three').Mesh} */ ((/** @type {any} */ (child)).data || child);
                const material = /** @type {CustomLandTextureMaterial} */ (mesh.material);
                const geometry = /** @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} */ (mesh.geometry);
                if (!geometry || !mesh.userData.tileinfo?.rectangle || !material?.map?.image
                    || !INTERNAL.intersectsTerrainTexture(geometry, bounds)) return;
                const owners = INTERNAL.queryTerrainTextureOwners(layer, geometry);
                const owner = owners[owners.length - 1] ?? state.owners.values().next().value;
                if (!owner) return;
                try {
                    owner.#refreshDeferredTerrainTexture(mesh, layer, geometry, [bounds]);
                    state.applied.set(child, revision);
                } catch (error) {
                    __GError__(owner, `표시 타일의 편집지형 텍스처 재합성 실패: ${String(error)}`);
                }
            }};
            group.addEventListener('childadded', state.onTileAdded);
            TERRAIN_TEXTURE_PRESENTATION.set(layer, state);
            presentation = state;
        }
        presentation.owners.add(this);
    }

    /**
     * 미뤄 둔 타일에는 현재 등록 순서의 합성을 적용합니다.
     * @param {import('three').Mesh} mesh 표시할 메시
     * @param {import('@U3dLayer').U3dLayer} layer 영상 레이어
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 타일 격자
     * @param {ReadonlyArray<UTerrainBounds>} dirty 미반영 범위
     */
    #refreshDeferredTerrainTexture(mesh, layer, geometry, dirty) {
        if (!this.#refreshTileTextureRegion(mesh, layer, geometry, dirty)) {
            // 미리 가렸던 첫 영상은 원본 위에 모든 유효 편집을 등록 순서대로 올립니다.
            if (!this.#restoreTileTexture(mesh, layer)) {
                for (const owner of INTERNAL.queryTerrainTextureOwners(layer, geometry)) owner.changeTexture(mesh);
            }
            if (this.#terrainTextureStrokePreview && this.isInclude(geometry)) {
                this.#terrainTexturePreviewTiles.set(mesh, layer);
            }
        }
    }

    /**
     * 바탕에 포함될 수 있는 다른 편집이 바뀌었으면 교차한 타일의 확인 결과만 제거합니다.
     * @param {import('@U3dLayer').U3dLayer} layer 편집이 바뀐 레이어
     * @param {UTerrainBounds | null} bounds 이전 영향 범위 또는 공간 범위가 없는 편집의 null
     * @param {UTerrainBounds} [nextBounds] 이동한 편집의 새 범위
     */
    #invalidateTerrainTexturePreviewBases(layer, bounds, nextBounds) {
        for (const owner of TERRAIN_TEXTURE_PREVIEW_OWNERS.get(layer) ?? []) {
            if (owner === this) continue;
            const bases = owner.#terrainTexturePreviewBases;
            if (!bases) continue;
            for (const [mesh, meshLayer] of owner.#terrainTexturePreviewTiles) {
                if (meshLayer !== layer) continue;
                const entry = bases.get(mesh);
                if (!entry) continue;
                if (!bounds || INTERNAL.intersectsTerrainTexture(entry.geometry, bounds)
                    || (nextBounds && INTERNAL.intersectsTerrainTexture(entry.geometry, nextBounds))) {
                    bases.delete(mesh);
                }
            }
        }
    }

    /**
     * 확정 편집이 바뀐 범위에서는 다음 획이 바탕을 사용하기 전에 다시 확인해야 합니다.
     * 픽셀과 편집 순서는 그대로 두어 획 확정 때 이전 합성 뒤에 이어 그릴 수 있습니다.
     *
     * @param {import('@U3dLayer').U3dLayer} layer 편집이 바뀐 레이어
     * @param {UTerrainBounds | null} bounds 이전 영향 범위 또는 공간 범위가 없는 편집의 null
     * @param {UTerrainBounds} [nextBounds] 이동한 편집의 새 범위
     * @param {boolean} [keepStrokeBase=false] 이번 획을 추가하기 전 바탕을 확정 처리에만 보관할지 여부
     * @param {ReadonlyArray<UTerrainBounds> | CustomLandTerrainTextureIndex} [rectangleFootprint] 바뀐 사각형이나 현재 사각형 획의 인덱스
     */
    #invalidateCommittedTerrainTiles(layer, bounds, nextBounds, keepStrokeBase = false, rectangleFootprint) {
        if (rectangleFootprint && !('tree' in rectangleFootprint) && rectangleFootprint.length === 0) return;
        const previous = COMMITTED_TERRAIN_TILE_REVISIONS.get(layer);
        if (previous === undefined) return;
        // 캐시와 표시 그룹에서 모두 빠졌던 타일은 돌아왔을 때 바탕을 다시 확인합니다.
        const revision = previous + 1;
        COMMITTED_TERRAIN_TILE_REVISIONS.set(layer, revision);
        const group = TERRAIN_TEXTURE_PRESENTATION.get(layer)?.group;
        /** @param {import('three').Object3D} tile 표시 중이거나 캐시에 남은 영상 타일 */
        const invalidate = tile => {
            const mesh = /** @type {import('three').Mesh} */ ((/** @type {any} */ (tile)).data || tile);
            const texture = (/** @type {CustomLandTextureMaterial} */ (mesh.material))?.map;
            const canvas = texture && COMPOSITE_TEXTURES.get(texture)?.context.canvas;
            const saved = canvas && COMMITTED_TERRAIN_BACKGROUNDS.get(canvas);
            const complete = saved?.completeFor;
            if (!saved || !complete || complete.layer !== layer || complete.revision !== previous) return;
            let affected = !bounds || INTERNAL.intersectsTerrainTexture(complete.geometry, bounds)
                || (nextBounds !== undefined && INTERNAL.intersectsTerrainTexture(complete.geometry, nextBounds));
            if (affected && rectangleFootprint) {
                affected = 'tree' in rectangleFootprint
                    ? INTERNAL.intersectsTerrainTextureRectangles(rectangleFootprint, saved.bounds)
                    : rectangleFootprint.some(area => INTERNAL.intersectsTerrainTexture(complete.geometry, area));
            }
            if (affected) {
                if (keepStrokeBase && mesh.geometry === complete.geometry && (!group || isTerrainTextureTileVisible(layer, group, tile))) {
                    this.#rememberTerrainTexturePreviewBase(mesh, layer, complete.geometry, saved);
                }
                saved.completeFor = null;
            } else {
                complete.revision = revision;
            }
        };
        for (const key of layer.getCacheKeys()) {
            const tile = layer.getCacheByKey(key);
            if (tile instanceof Mesh) invalidate(tile);
        }
        for (const child of group?.children ?? []) invalidate(child);
    }

    /**
     * 확인한 타일 바탕을 현재 획의 미리보기와 확정에 사용합니다.
     *
     * @param {import('three').Mesh} mesh 타일 메시
     * @param {import('@U3dLayer').U3dLayer} layer 타일 영상 레이어
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 바탕을 확인한 타일 격자
     * @param {CustomLandCommittedBrushBackground} background 현재 획에 앞선 확정 바탕
     */
    #rememberTerrainTexturePreviewBase(mesh, layer, geometry, background) {
        this.#terrainTexturePreviewTiles.set(mesh, layer);
        (this.#terrainTexturePreviewBases ??= new WeakMap()).set(mesh, {geometry, background});
        let previews = TERRAIN_TEXTURE_PREVIEW_OWNERS.get(layer);
        if (!previews) {
            previews = new Set();
            TERRAIN_TEXTURE_PREVIEW_OWNERS.set(layer, previews);
        }
        previews.add(this);
    }

    /** 획을 끝낼 때 사용 중인 타일 확인과 레이어 등록을 해제합니다. */
    #releaseTerrainTexturePreviewBases() {
        if (!this.#terrainTexturePreviewBases) return;
        this.#terrainTexturePreviewBases = null;
        for (const layer of this.#textureLayers) {
            const owners = TERRAIN_TEXTURE_PREVIEW_OWNERS.get(layer);
            if (owners?.delete(this) && owners.size === 0) TERRAIN_TEXTURE_PREVIEW_OWNERS.delete(layer);
        }
    }

    /**
     * 이미 합성된 타일은 같은 캔버스에 변경된 픽셀만 다시 그립니다.
     *
     * @param {import('three').Mesh} mesh 대상 영상 타일
     * @param {import('@U3dLayer').U3dLayer} layer 영상 레이어
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 타일 경계 제공 격자
     * @param {ReadonlyArray<UTerrainBounds>} dirty 이번 프레임의 변경 범위
     * @param {ReadonlyArray<CustomLandTerrainTextureShape>} [brushAdditions] 이번 갱신에서 추가된 브러시 원
     * @param {boolean} [finishStroke=false] 미리보기에서 확정으로 넘어가는 같은 획인지 여부
     * @returns {boolean} 기존 타일 텍스처로 처리했는지 여부
     */
    #refreshTileTextureRegion(mesh, layer, geometry, dirty, brushAdditions, finishStroke = false) {
        const mat = /** @type {CustomLandTextureMaterial} */ (mesh.material);
        const texture = mat?.map;
        const baseTexture = mat?._oriMap;
        const base = baseTexture?.image;
        if (!baseTexture || !base || !texture) return false;
        const output = this.#getCompositeContext(texture, mat);
        if (!output) return false;
        const mapping = this.#getTileTextureMapping(mesh);
        const scratch = mapping ? INTERNAL.getTerrainTextureScratch(OL_SIZE) : null;
        if (!mapping || !scratch) return false;

        const gpu = GPU_BRUSH_PREVIEWS.get(texture);
        const strokePreview = this.#terrainTextureStrokePreview;
        const committed = (strokePreview || finishStroke) && !gpu ? COMMITTED_TERRAIN_BACKGROUNDS.get(output.canvas) : undefined;
        const saved = committed && this.#terrainTexturePreviewTiles.get(mesh) === layer
            ? this.#terrainTexturePreviewBases?.get(mesh) : undefined;
        const complete = committed?.completeFor;
        const reuse = committed
            && ((saved && saved.geometry === geometry && saved.background === committed)
                || (strokePreview && complete?.layer === layer && complete.geometry === geometry
                    && complete.revision === COMMITTED_TERRAIN_TILE_REVISIONS.get(layer)
                    && INTERNAL.canAppendTerrainTexturePreview(layer, this)))
            && matchesCommittedTerrainTile(committed, baseTexture, mapping)
            && this.changeTexture === CustomLand.prototype.changeTexture && this._changeImage === CustomLand.prototype._changeImage
            ? committed.context.canvas : null;
        if (!reuse) this.#terrainTexturePreviewBases?.delete(mesh);
        else if (strokePreview && committed && (!saved || saved.background !== committed || saved.geometry !== geometry)) {
            this.#rememberTerrainTexturePreviewBase(mesh, layer, geometry, committed);
        }
        const owners = reuse ? null : INTERNAL.queryTerrainTextureOwners(layer, geometry);
        // 상속된 합성 메서드의 의미를 보존하려면 기존 위임 경로에서 호출해야 합니다.
        if (owners?.some(owner => owner.changeTexture !== CustomLand.prototype.changeTexture
            || owner._changeImage !== CustomLand.prototype._changeImage)) return false;

        const {bounds, imageRect} = mapping;
        const additions = owners?.length === 1 && owners[0] === this ? brushAdditions : undefined;
        const brushTexture = this._texture;
        const land = brushTexture?.image;
        const renderer = this.drawArg._app._renderer;
        const gpuEligible = !!additions && this.#terrainBrushPreview && texture instanceof UCanvasTexture
            && mapping.level >= 18 && renderer && !renderer.getContext().isContextLost()
            && typeof ImageBitmap !== 'undefined' && base instanceof ImageBitmap && land instanceof ImageBitmap
            && brushTexture && base.width > 0 && land.width > 0 && texture.colorSpace === UDEF.getShadowEncoding()
            && (!gpu || gpu.owner === this && gpu.renderer === renderer && gpu.version === texture.version
                && gpu.base === base && gpu.land === land && gpu.baseVersion === baseTexture.version
                && gpu.landVersion === brushTexture.version && (!gpu.tile || renderer.properties.has(gpu.tile.mask.texture))
                && bounds.every((value, axis) => value === gpu.bounds[axis]));
        const releaseGpu = gpu && !gpuEligible;
        const restoreGpu = releaseGpu && gpu.tile !== null;
        if (releaseGpu) gpu.release();
        if (additions && !INTERNAL.intersectsTerrainBrushAdditions(bounds, additions, OL_SIZE)) {
            if (restoreGpu) return this.#restoreTerrainGpuCanvas(gpu.owner, texture, mat, mapping);
            if (texture.colorSpace !== UDEF.getShadowEncoding()) this.#updateCompositeTexture(texture);
            return true;
        }
        /** @type {Array<CustomLandTexturePixelRect>} */
        const pixels = [];
        for (const region of restoreGpu ? [...dirty, gpu.owner.#terrainTextureRecord?.bounds ?? dirty[0]] : dirty) {
            const rect = INTERNAL.getTerrainTextureDirtyRect(imageRect, region, OL_SIZE);
            if (rect) pixels.push(rect);
        }
        if (pixels.length === 0) return true;

        const lastOwner = owners ? owners[owners.length - 1] === this : true;
        const lastStrokePreview = lastOwner && strokePreview;
        if (lastStrokePreview) this.#terrainTexturePreviewTiles.set(mesh, layer);

        const patch = !restoreGpu && additions && mapping.level >= 18
            && this.#terrainTextureIndex && this._texture && this.isUseTexture() && this.isInclude(geometry)
            ? INTERNAL.getTerrainBrushTexturePatch(output.canvas, this.#terrainTextureIndex, imageRect, bounds, pixels[0],
                additions, baseTexture, this._texture, this.drawArg._app.getImproveValue()) : null;
        if (patch?.reusable) {
            if (texture.colorSpace !== UDEF.getShadowEncoding()) this.#updateCompositeTexture(texture);
            return true;
        }
        if (gpuEligible && pixels.length === 1 && this.#terrainTextureIndex && this.isUseTexture() && this.isInclude(geometry)) {
            try {
                if (this.#paintGpuBrushTile(renderer, texture, mat, baseTexture, base, land, output, scratch, mapping, pixels[0], additions)) {
                    patch?.commit();
                    return true;
                }
            } catch (error) {
                __GError__(this, `편집지형 GPU 브러시 합성 실패: ${String(error)}`);
            }
            const failed = GPU_BRUSH_PREVIEWS.get(texture);
            if (failed) {
                failed.release();
                const recordBounds = this.#terrainTextureRecord?.bounds;
                if (recordBounds && failed.tile) {
                    const region = INTERNAL.getTerrainTextureDirtyRect(imageRect, recordBounds, OL_SIZE);
                    if (region) pixels.push(region);
                }
            }
        }

        // 첫 유효 편집은 원본 방향을 사용하고 이후 편집에는 같은 픽셀 범위의 합성 결과를 넘깁니다.
        let background = reuse ?? base;
        let firstOwner = 0;
        if (lastStrokePreview && owners && owners.length > 1) {
            try {
                const previousEdits = this.#getCommittedTerrainBackground(output.canvas, scratch, geometry, mapping, baseTexture, owners.slice(0, -1));
                if (previousEdits) {
                    background = previousEdits;
                    firstOwner = owners.length - 1;
                    if (this.#textureLayers.has(layer) && owners.every(owner => owner.#terrainTextureRecord !== null)) {
                        const savedBackground = COMMITTED_TERRAIN_BACKGROUNDS.get(output.canvas);
                        if (savedBackground?.context.canvas === previousEdits) {
                            this.#rememberTerrainTexturePreviewBase(mesh, layer, geometry, savedBackground);
                        }
                    }
                }
            } catch {
                // 바탕을 준비하지 못하면 평소처럼 소유자별로 합성하고 오류를 처리합니다.
            }
        }
        /** @type {Array<number> | undefined} */
        let dirtyShapeBounds;
        const ownerCount = owners?.length ?? 1;
        for (let ownerIndex = firstOwner; ownerIndex < ownerCount; ownerIndex++) {
            const owner = owners ? owners[ownerIndex] : this;
            try {
                if (owner.isDisposed() || !owner.isUseTexture() || !owner._texture?.image || !owner.isInclude(geometry)) continue;
                const index = owner.#terrainTextureIndex;
                let searchBounds = bounds;
                const brush = !!index && owner.#terrainTextureRecord?.operation.kind === 'brush';
                if (brush) {
                    dirtyShapeBounds ??= INTERNAL.getTerrainTextureDirtyShapeBounds(imageRect, pixels, bounds);
                    searchBounds = dirtyShapeBounds;
                }
                if (owner.#paintTerrainTextureOwner(output, scratch, pixels, background, mapping, searchBounds, brush && owner === this)) {
                    background = output.canvas;
                    patch?.commit();
                }
            } catch (error) {
                __GError__(owner, `편집지형 타일 텍스처 재합성 실패: ${String(error)}`);
            }
        }
        if (background !== output.canvas) INTERNAL.restoreTerrainTextureRegion(output, pixels, background);
        this.#updateCompositeTexture(texture, pixels);
        return true;
    }

    /**
     * 미리보기에서 원의 내부를 GPU로 갱신합니다. 타일 경계는 Canvas가 계산한 픽셀을 유지합니다.
     *
     * @param {import('three').WebGLRenderer} renderer 타일 렌더러
     * @param {import('@UCanvasTexture').UCanvasTexture} texture 현재 타일의 합성 텍스처
     * @param {CustomLandTextureMaterial} material 타일 재질
     * @param {import('three').Texture} baseTexture 원본 영상 텍스처
     * @param {ImageBitmap} base 원본 영상
     * @param {ImageBitmap} land 브러시 영상
     * @param {CanvasRenderingContext2D} output 타일 캔버스의 문맥
     * @param {CanvasRenderingContext2D} scratch 보조 합성용 문맥
     * @param {{bounds: Array<number>, imageRect: import('@UGeoRect').UGeoRect, level: number}} mapping 타일 좌표 변환
     * @param {CustomLandTexturePixelRect} dirty 이번 미리보기의 변경 픽셀
     * @param {ReadonlyArray<CustomLandTerrainTextureShape>} additions 새로 추가한 브러시 원
     * @returns {boolean} GPU 미리보기를 반영했으면 true
     */
    #paintGpuBrushTile(renderer, texture, material, baseTexture, base, land, output, scratch, mapping, dirty, additions) {
        let gpu = GPU_BRUSH_PREVIEWS.get(texture);
        const index = this.#terrainTextureIndex;
        if (!index || !this._texture || renderer.getRenderTarget() !== null) return false;
        const edge = INTERNAL.TERRAIN_BRUSH_PREVIEW_BORDER;
        const right = dirty.x + dirty.width, bottom = dirty.y + dirty.height;
        const edgeOnly = right <= edge || bottom <= edge || dirty.x >= OL_SIZE - edge || dirty.y >= OL_SIZE - edge;
        const {imageRect, bounds} = mapping;
        const addedEllipses = INTERNAL.getTerrainBrushGpuEllipses(imageRect, additions);
        if (addedEllipses.length === 0) return false;
        const crossesEdge = dirty.x < edge || dirty.y < edge || right > OL_SIZE - edge || bottom > OL_SIZE - edge;
        const edgeEllipses = gpu ? addedEllipses
            : INTERNAL.getTerrainBrushGpuEllipses(imageRect, INTERNAL.queryTerrainTextureShapes(index, bounds));
        // 이번 변경이 타일 가장자리의 Canvas 합성을 다시 요구하는지 판정합니다.
        const edgeUpdate = !gpu || crossesEdge ? INTERNAL.getTerrainBrushGpuBorderUpdate(gpu?.border, edgeEllipses, dirty, OL_SIZE) : null;
        const canvasPainted = edgeOnly || (crossesEdge && (!gpu || !!edgeUpdate?.repaint));
        if (canvasPainted) {
            const search = INTERNAL.getTerrainTextureDirtyShapeBounds(mapping.imageRect, [dirty], mapping.bounds);
            if (!this.#paintTerrainTextureOwner(output, scratch, [dirty], base, mapping, search, true)) return false;
            if (!INTERNAL.uploadTerrainTextureRegions(renderer, texture, [dirty])) {
                if (gpu?.tile) return false;
                this.#updateCompositeTexture(texture);
                if (gpu) gpu.version = texture.version;
            }
        }
        if (!gpu) {
            const release = () => {
                texture.removeEventListener('dispose', release);
                this.#terrainGpuTextures.delete(texture);
                GPU_BRUSH_PREVIEWS.delete(texture);
                gpu?.tile?.dispose();
            };
            const finish = () => {
                release();
                if (gpu?.tile && material.map === texture) this.#restoreTerrainGpuCanvas(this, texture, material, mapping, true);
            };
            // 이후 브러시 갱신에서 가장자리 합성의 재사용 여부를 판단할 상태를 보관합니다.
            gpu = {owner: this, renderer, tile: null, border: INTERNAL.createTerrainBrushGpuBorder(OL_SIZE), pending: null,
                bounds, base, land, baseVersion: baseTexture.version,
                landVersion: this._texture.version, version: texture.version, release, finish};
            GPU_BRUSH_PREVIEWS.set(texture, gpu);
            this.#terrainGpuTextures.add(texture);
            texture.addEventListener('dispose', release);
        }
        if (edgeUpdate) {
            for (const block of edgeUpdate.touched) gpu.border.touchedBorder[block] = 1;
            if (canvasPainted) for (const block of edgeUpdate.solid) gpu.border.solidBorder[block] = 1;
        }
        if (canvasPainted) {
            // Canvas가 이미 화면을 갱신했으면 다음 GPU 합성까지 새 원만 모아 둡니다.
            if (gpu.pending && gpu.pending.length + additions.length <= 256) gpu.pending.push(...additions);
            else gpu.pending = null;
            return true;
        }
        if (!gpu.tile) {
            const colors = INTERNAL.getTerrainBrushGpuColors(OL_SIZE, base, land);
            if (!colors) return false;
            // 이 타일의 후속 GPU 합성에서 재사용할 자원을 준비합니다.
            gpu.tile = INTERNAL.createTerrainBrushGpuTile(renderer, colors.original, colors.painted);
        }
        const stamps = gpu.pending === null
            ? INTERNAL.getTerrainBrushGpuEllipses(imageRect, INTERNAL.queryTerrainTextureShapes(index, bounds))
            : [...INTERNAL.getTerrainBrushGpuEllipses(imageRect, gpu.pending), ...addedEllipses];
        if (gpu.pending === null) gpu.tile.initialized = false;
        gpu.pending = [];
        // GPU 합성 결과로 현재 타일 텍스처의 내부 변경 영역을 갱신합니다.
        return INTERNAL.paintTerrainBrushGpuTile(gpu.tile, stamps, texture, dirty);
    }

    /**
     * 다른 경로에서 다시 그리기 전에 GPU 미리보기의 브러시를 원본부터 Canvas에 반영합니다.
     *
     * @param {CustomLand} owner 미리보기를 사용한 편집 객체
     * @param {import('three').Texture} texture 기존 합성 텍스처
     * @param {CustomLandTextureMaterial} material 타일 재질
     * @param {{bounds: Array<number>, imageRect: import('@UGeoRect').UGeoRect, level: number}} mapping 타일 좌표 변환
     * @param {boolean} [keepBorder=false] 같은 획을 확정하며 Canvas로 계산한 가장자리를 유지할지 여부
     * @returns {boolean} 기존 합성 텍스처로 복원했으면 true
     */
    #restoreTerrainGpuCanvas(owner, texture, material, mapping, keepBorder = false) {
        const output = this.#getCompositeContext(texture, material);
        const scratch = INTERNAL.getTerrainTextureScratch(OL_SIZE);
        const base = material._oriMap?.image;
        if (!output || !scratch || !base) return false;
        const dirty = [{x: 0, y: 0, width: OL_SIZE, height: OL_SIZE}];
        const edge = INTERNAL.TERRAIN_BRUSH_PREVIEW_BORDER;
        const copy = keepBorder ? [{x: edge, y: edge, width: OL_SIZE - edge * 2, height: OL_SIZE - edge * 2}] : dirty;
        if (!owner.#paintTerrainTextureOwner(output, scratch, dirty, base, mapping, mapping.bounds, true, copy)) {
            INTERNAL.restoreTerrainTextureRegion(output, copy, base);
        }
        this.#updateCompositeTexture(texture, copy);
        return true;
    }

    /**
     * 타일에 합성할 확정 편집의 원본 정보를 확인합니다.
     *
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 타일 지오메트리
     * @returns {CustomLandCommittedTextureSource | null | undefined} 합성 후보, 바탕 합성 미지원이면 null, 합성 대상이 아니면 undefined
     */
    #getCommittedTextureSource(geometry) {
        const texture = this._texture;
        const image = texture?.image;
        if (this.isDisposed() || !this.isUseTexture() || !texture || !image || !this.isInclude(geometry)) return undefined;
        const record = this.#terrainTextureRecord;
        if (this.#terrainTexturePreview || !record || !this.#terrainTextureIndex
            || (record.operation.kind !== 'brush' && record.region?.kind !== 'rectangles')
            || this.changeTexture !== CustomLand.prototype.changeTexture || this._changeImage !== CustomLand.prototype._changeImage
            || !(image instanceof ImageBitmap) || image.width === 0 || image.height === 0) return null;
        return {owner: this, record, texture, image, version: texture.version, sourceVersion: texture.source.version};
    }

    /**
     * 브러시 앞에 합성할 확정 편집을 현재 미리보기 출력과 별도로 보관합니다.
     *
     * @param {HTMLCanvasElement} output 현재 타일의 합성 캔버스
     * @param {CanvasRenderingContext2D} scratch 중간 합성 문맥
     * @param {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} geometry 타일 지오메트리
     * @param {{bounds: Array<number>, imageRect: import('@UGeoRect').UGeoRect, level: number}} mapping 타일의 월드·픽셀 변환
     * @param {import('three').Texture} baseTexture 타일 원본 영상
     * @param {Array<CustomLand>} owners 등록 순서의 확정 바탕 후보
     * @returns {HTMLCanvasElement | null} 재사용 가능한 확정 바탕
     */
    #getCommittedTerrainBackground(output, scratch, geometry, mapping, baseTexture, owners) {
        const base = baseTexture.image;
        if (typeof ImageBitmap !== 'function' || !(base instanceof ImageBitmap) || base.width === 0 || base.height === 0) return null;
        /** @type {Array<CustomLandCommittedTextureSource>} */
        const edits = [];
        for (const owner of owners) {
            const edit = owner.#getCommittedTextureSource(geometry);
            if (edit === null) return null;
            if (edit) edits.push(edit);
        }
        if (!edits.length) return null;

        const {bounds, level} = mapping;
        const previous = COMMITTED_TERRAIN_BACKGROUNDS.get(output);
        const extendsPrevious = previous && matchesCommittedTerrainTile(previous, baseTexture, mapping)
            && previous.edits.length <= edits.length && previous.edits.every((earlier, index) => {
                const edit = edits[index];
                return earlier.owner === edit.owner && earlier.record === edit.record && earlier.texture === edit.texture
                    && earlier.image === edit.image && earlier.version === edit.version && earlier.sourceVersion === edit.sourceVersion;
            });
        if (extendsPrevious && previous.edits.length === edits.length) return previous.context.canvas;

        let context = previous?.context;
        if (!context) {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = OL_SIZE;
            context = canvas.getContext('2d') ?? undefined;
        }
        if (!context) return null;
        // 바탕 캔버스의 갱신이 실패하면 이전 정보로 일부만 변경된 픽셀을 재사용하지 않습니다.
        COMMITTED_TERRAIN_BACKGROUNDS.delete(output);
        const full = [{x: 0, y: 0, width: OL_SIZE, height: OL_SIZE}];
        let background = extendsPrevious ? context.canvas : base;
        const first = extendsPrevious ? previous.edits.length : 0;
        for (let index = first; index < edits.length; index++) {
            if (edits[index].owner.#paintTerrainTextureOwner(context, scratch, full, background, mapping, bounds)) {
                background = context.canvas;
            }
        }
        if (background !== context.canvas) return null;
        const baseFlipped = !!(/** @type {ImageBitmap & {_imageFlipY?: boolean}} */ (base))._imageFlipY;
        COMMITTED_TERRAIN_BACKGROUNDS.set(output, {context, base, baseTexture, baseVersion: baseTexture.version,
            baseSourceVersion: baseTexture.source.version, baseFlipped, bounds, level, edits, completeFor: null});
        return context.canvas;
    }

    /**
     * 미리보기가 닿았던 타일의 바탕에 이번에 확정된 획을 반영합니다.
     */
    #finishTerrainTextureBackgrounds() {
        const full = [{x: 0, y: 0, width: OL_SIZE, height: OL_SIZE}];
        const rectangles = this.#terrainTextureRecord?.region?.kind === 'rectangles' ? this.#terrainTextureIndex : null;
        for (const [mesh, layer] of this.#terrainTexturePreviewTiles) {
            try {
                const group = TERRAIN_TEXTURE_PRESENTATION.get(layer)?.group;
                if (group && !isTerrainTextureTileVisible(layer, group, mesh)) continue;
                const material = /** @type {CustomLandTextureMaterial} */ (mesh.material);
                const texture = material?.map, base = material?._oriMap;
                if (!texture || !base) continue;
                const output = this.#getCompositeContext(texture, material);
                const mapping = this.#getTileTextureMapping(mesh);
                const scratch = output && mapping ? INTERNAL.getTerrainTextureScratch(OL_SIZE) : null;
                if (!output || !mapping || !scratch) continue;
                if (rectangles && !INTERNAL.intersectsTerrainTextureRectangles(rectangles, mapping.bounds)) continue;
                const geometry = /** @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} */ (mesh.geometry);
                const prefix = this.#terrainTexturePreviewBases?.get(mesh);
                let confirmed = COMMITTED_TERRAIN_BACKGROUNDS.get(output.canvas);
                if (confirmed && prefix?.geometry === geometry && prefix.background === confirmed
                    && matchesCommittedTerrainTile(confirmed, base, mapping)) {
                    const edit = this.#getCommittedTextureSource(geometry);
                    if (edit === null) confirmed = undefined;
                    else if (edit) {
                        // 화면의 미리보기 픽셀 대신 최종 도형을 이전 확정 바탕 뒤에 합성합니다.
                        COMMITTED_TERRAIN_BACKGROUNDS.delete(output.canvas);
                        this.#paintTerrainTextureOwner(confirmed.context, scratch, full, confirmed.context.canvas, mapping, mapping.bounds);
                        confirmed.edits.push(edit);
                        COMMITTED_TERRAIN_BACKGROUNDS.set(output.canvas, confirmed);
                    }
                } else confirmed = undefined;

                if (!confirmed) {
                    const owners = INTERNAL.queryTerrainTextureOwners(layer, geometry);
                    if (owners[owners.length - 1] !== this) continue;
                    const background = this.#getCommittedTerrainBackground(output.canvas, scratch, geometry, mapping, base, owners);
                    confirmed = COMMITTED_TERRAIN_BACKGROUNDS.get(output.canvas);
                    if (!confirmed || confirmed.context.canvas !== background || !owners.every(owner => owner.#terrainTextureRecord !== null)) {
                        continue;
                    }
                }
                const revision = COMMITTED_TERRAIN_TILE_REVISIONS.get(layer) ?? 0;
                COMMITTED_TERRAIN_TILE_REVISIONS.set(layer, revision);
                confirmed.completeFor = {layer, geometry, revision};
            } catch (error) {
                __GError__(this, `확정 브러시 타일 바탕 합성 실패: ${String(error)}`);
            }
        }
        this.#terrainTexturePreviewTiles.clear();
    }

    /**
     * @param {CanvasRenderingContext2D} output 변경 픽셀을 기록할 문맥
     * @param {CanvasRenderingContext2D} scratch 중간 합성 문맥
     * @param {ReadonlyArray<CustomLandTexturePixelRect>} pixels 다시 그릴 영역
     * @param {CanvasImageSource} background 원본 또는 직전 합성 이미지
     * @param {{bounds: Array<number>, imageRect: import('@UGeoRect').UGeoRect, level: number}} mapping 타일의 월드·픽셀 변환
     * @param {Array<number>} searchBounds 현재 도형을 조회할 월드 경계
     * @param {boolean} [reuseBrushPath=false] 지금 갱신하는 획의 원 경로를 보관할지 여부
     * @param {ReadonlyArray<CustomLandTexturePixelRect>} [copyPixels=pixels] 타일에 기록할 픽셀 영역
     * @returns {boolean} 유효 경로를 합성했는지 여부
     */
    #paintTerrainTextureOwner(output, scratch, pixels, background, mapping, searchBounds, reuseBrushPath = false, copyPixels = pixels) {
        const {bounds, imageRect} = mapping;
        const index = this.#terrainTextureIndex;
        if (index && this.#terrainTextureRecord?.region?.kind === 'rectangles' && typeof Path2D === 'function') {
            const path = INTERNAL.getTerrainTextureRectanglePath(index, output.canvas, imageRect, bounds);
            return !!path && INTERNAL.paintTerrainTextureRegion(output, scratch, pixels, background, this._texture?.image, path, copyPixels);
        }
        let shapes = index ? INTERNAL.queryTerrainTextureShapes(index, searchBounds) : null;
        // 좁힌 범위에 경로가 없어도 타일 전체의 첫 합성 단계는 원본 방향을 결정할 수 있습니다.
        if (index && searchBounds !== bounds && shapes?.length === 0) {
            searchBounds = bounds;
            shapes = INTERNAL.queryTerrainTextureShapes(index, bounds);
        }
        if (shapes?.length === 0) return false;
        if (reuseBrushPath && index && shapes && typeof Path2D === 'function' && typeof Path2D.prototype.addPath === 'function') {
            if (INTERNAL.isTerrainBrushClipCovered(shapes, searchBounds)) {
                // 모든 변경 픽셀이 원의 내부에 있으면 안티앨리어싱 경계를 그릴 필요가 없습니다.
                return INTERNAL.paintTerrainTextureRegion(output, scratch, pixels, background, this._texture?.image, context => {
                    context.rect(0, 0, OL_SIZE, OL_SIZE);
                    return true;
                }, copyPixels);
            }
            // 상위 영상 타일의 서브픽셀 경계는 기존 원 경로 그대로 래스터합니다.
            const parts = mapping.level >= 18 ? INTERNAL.getTerrainBrushClipParts(imageRect, bounds, pixels, shapes) : null;
            const path = INTERNAL.getTerrainTextureBrushPath(index, output.canvas, imageRect, bounds, parts?.shapes ?? shapes);
            if (parts) {
                const coveredPath = path ? new Path2D(path) : new Path2D();
                for (const {x, y, width, height} of parts.solid) coveredPath.rect(x, y, width, height);
                return INTERNAL.paintTerrainTextureRegion(output, scratch, pixels, background, this._texture?.image, coveredPath, copyPixels);
            }
            if (path) return INTERNAL.paintTerrainTextureRegion(output, scratch, pixels, background, this._texture?.image, path, copyPixels);
        }
        return INTERNAL.paintTerrainTextureRegion(output, scratch, pixels, background, this._texture?.image, context => {
            if (this.#appendTileTexturePath(context, imageRect, shapes)) return true;
            return !!index && searchBounds !== bounds
                && this.#appendTileTexturePath(context, imageRect, INTERNAL.queryTerrainTextureShapes(index, bounds));
        }, copyPixels);
    }

    /**
     * 공통 편집기의 정의와 호환 객체를 연결하며 편집 버전이 달라진 체적 결과를 무효화합니다.
     *
     * @param {UTerrainEditRecord} record 확정된 편집 정의
     * @param {function(CustomLandCO): void} updateParameter 기존 setter가 전달할 편집 변경
     * @param {boolean} [preparedMesh=false] 이번 확정 정의를 만든 사면 메시와 외곽선의 재사용 허용 여부
     *
     * @ignore
     */
    _bindTerrainEdit(record, updateParameter, preparedMesh = false) {
        const {id, region, operation, legacyOptions} = record;
        if (region?.kind !== 'polygon' || (operation.kind !== 'setHeight' && operation.kind !== 'legacySlope')) {
            throw new TypeError('편집 지형은 다각형의 평탄 높이 또는 사면 정의에 연결할 수 있습니다.');
        }
        if (this._terrainEditId !== record.editId || this._terrainEditVersion !== record.version) {
            this._volumePromise?.reject(new UAbortError('편집 정의가 변경되어 이전 체적 계산을 취소했습니다.'));
            this._volumePromise = undefined;
            this.tiles = [];
            this.tileMap.clear();
            this.geometry = undefined;
            this.inclineGeometry = undefined;
            this.state = 'none';
        }
        this._terrainEditId = record.editId;
        this._terrainEditVersion = record.version;
        this._terrainParameterSetter = updateParameter;
        // 편집기가 전달한 독립 기록을 확정 정의로 보관합니다.
        this.#editDefinition = Object.freeze({id, region, operation, legacyOptions: CustomLand._normalizeGeoVertexOptions(legacyOptions)});
        if (operation.kind === 'legacySlope') {
            this._inclineEdit = true;
            // 이번 정의를 만든 메시가 그대로 있으므로 직렬화한 삼각형으로 다시 만들지 않습니다.
            if (preparedMesh && this._inclineMesh) return;
            // 저장된 월드 사면을 그대로 사용하여 복원 시 현재 화면 높이로 사면을 다시 계산하지 않습니다.
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new BufferAttribute(new Float64Array(operation.triangles), 3));
            geometry.computeBoundingBox();
            geometry.computeBoundingSphere();
            if (this._inclineMesh) {
                this._inclineMesh.geometry.dispose();
                const materials = Array.isArray(this._inclineMesh.material) ? this._inclineMesh.material : [this._inclineMesh.material];
                for (const material of materials) material.dispose();
            }
            this._inclineMesh = new Mesh(geometry, new MeshBasicMaterial({side: DoubleSide}));
            this._inclineMesh.updateMatrixWorld(true);
            this.vertex = operation.flatRings[0].map(point => new Vector3(point.x, point.y, 0));
            this.#geoVertex = this.vertex.map(/** @param {WorldPosition} point */ point => this.drawArg.getWorldToGeographic(point.x, point.y));
            if (this.box) {
                this.box.setFromPoints(this.vertex);
                this.box.geoVertex = this.vertex;
            }
            this._inclineVertex = region.rings[0].map(point => new Vector3(point.x, point.y, 0));
            this._inclineGeoVertex = this._inclineVertex.map(/** @param {WorldPosition} point */ point => this.drawArg.getWorldToGeographic(point.x, point.y));
            this._inclineBox = new UBox3().setFromPoints(this._inclineVertex);
            this._inclineBox.geoVertex = this._inclineVertex;
            this._drawGeoVertex = this._inclineGeoVertex;
        }
    }

    static textureDefaultUrl = 'default';
    static textureCache = new Map();

    /**
     * @param {DemTile} tile
     * @param {DemMask} mask
     * @param {number} areaPerCell
     * @param {VolumeResult | undefined} result
     * @return {VolumeResult}
     *
     * @ignore
     */
    #calculateVolume(tile, mask, areaPerCell, result) {
        if (!result) {
            result = {
                before: 0,
                after: 0,
                cut: 0,
                fill: 0,
                containShellCount: 0,
                averageHeight: 0,
                minHeight: 100000,
                maxHeight: -100000
            };
        }

        // 타일 공통 값은 표본 루프 밖에서 한 번만 읽어 대규모 영역 분석 시 반복 속성 조회와 함수 호출을 줄인다.
        const data = tile.data;
        const width = tile.width;
        const noData = tile.noData;
        const hasNoData = defined(noData);
        const heightScale = tile.heightScale;
        const heightOffset = tile.heightOffset;
        const targetHeight = this.height;
        for (let i = 0; i < mask.original.length; i++) {
            const maskIndex = mask.original[i];
            const tileIndex = maskIndex[0] + (maskIndex[1] * width);
            const rawHeight = data[tileIndex];

            // UMF 2.0 NoData는 양자화를 풀기 전의 원시 표본과 비교해야 실제 고도 0m와 혼동하지 않는다.
            if (hasNoData && rawHeight === noData) continue;

            const beforeHeight = rawHeight * heightScale + heightOffset;
            if (!Number.isFinite(beforeHeight)) continue;

            result.before += beforeHeight * areaPerCell;
            result.after += targetHeight * areaPerCell;
            result.containShellCount++;
            result.averageHeight += beforeHeight;
            if (result.minHeight > beforeHeight) result.minHeight = beforeHeight;
            if (result.maxHeight < beforeHeight) result.maxHeight = beforeHeight;

            if (targetHeight < beforeHeight) {
                result.cut += (beforeHeight - targetHeight) * areaPerCell;
            }
            //+ 성토
            else if (targetHeight > beforeHeight) {
                result.fill += (targetHeight - beforeHeight) * areaPerCell;
            }
        }

        return result;
    }

    /**
     * 편집지형 경사면의 Z값(Incline ZValue)을 반환하는 함수
     * @param {number} x x값
     * @param {number} y y값
     * @param {number} z z값
     * @return {number} 경사면의 Z값 (미터 단위)
     */
    getInclineZValue(x, y, z) {
        if (!defined(x) || !defined(y)) {
            return UDEF.TERRAIN_NO_DATA;
        }
        if (!defined(this._inclineMesh)) {
            U3dMessage.debug(this._classtype, U3dMessage.CNT.ANALY.CUSTOMLAND2, '2787620');
            return z;
        }
        const googleScale = 1/UMathEngine.getRealScaleAtGoogle(this.center);
        const operation = this._terrainEditId === null ? undefined : this.#editDefinition?.operation;
        const storedOriginZ = operation?.kind === 'legacySlope' ? operation.originZ : undefined;
        const originZ = storedOriginZ ?? (this.height * googleScale + 1);
        originVec3.set(x, y, originZ);
        downRaycaster.set(originVec3, DOWN_VEC);
        const downIntersect = downRaycaster.intersectObject(/** @type {import('three').Object3D} */ (this._inclineMesh));

        if (downIntersect.length > 0) {
            if (storedOriginZ !== undefined) return originZ - downIntersect[0].distance;
            return (this.height* googleScale) - (downIntersect[0].distance-1);
        } else {
            return z;
        }
    }

    /**
     * @param {DemTile} tile
     * @param {DemMask} mask
     * @param {number} areaPerCell
     * @param {VolumeResult} result
     * @return {VolumeResult}
     *
     * @ignore
     */
    #calculateInclineVolume(tile, mask, areaPerCell, result) {
        if (!this._inclineEdit) return result;

        if (!result) {
            result = /** @type {VolumeResult} */ ({inclineBefore: 0, inclineAfter: 0, inclineCut: 0, inclineFill: 0, inclineShellCount: 0});
        } else {
            result.inclineBefore = result.inclineBefore || 0;
            result.inclineAfter = result.inclineAfter || 0;
            result.inclineCut = result.inclineCut || 0;
            result.inclineFill = result.inclineFill || 0;
            result.inclineShellCount = result.inclineShellCount || 0;
        }

        if (!mask.incline) return result;
        // incline 필드가 초기화된 이후이므로 Required 캐스트
        const requiredResult = /** @type {Required<VolumeResult>} */ (result);
        // 일반 체적 계산과 마찬가지로 타일 공통 값은 경사 표본 루프 밖에서 고정한다.
        const data = tile.data;
        const width = tile.width;
        const noData = tile.noData;
        const hasNoData = defined(noData);
        const heightScale = tile.heightScale;
        const heightOffset = tile.heightOffset;
        const targetHeight = this.height;
        for (let i = 0; i < mask.incline.length; i++) {
            const maskIndex = mask.incline[i];
            const tileIndex = maskIndex.tileIndex.x + (maskIndex.tileIndex.y * width);
            const rawHeight = data[tileIndex];
            if (hasNoData && rawHeight === noData) continue;

            const beforeHeight = rawHeight * heightScale + heightOffset;
            if (!Number.isFinite(beforeHeight)) continue;

            let inclineHeight = this.getInclineZValue(maskIndex.worldCoord.x, maskIndex.worldCoord.y, beforeHeight);
            if (!Number.isFinite(inclineHeight) || inclineHeight === UDEF.TERRAIN_NO_DATA) {
                U3dMessage.debug("CustomLand", "계산오류 incline 좌표:" + maskIndex.worldCoord.x + "," + maskIndex.worldCoord.y, '7823948');
                continue;
            }
            requiredResult.inclineShellCount++;
            requiredResult.inclineBefore += beforeHeight * areaPerCell;
            if (targetHeight < beforeHeight) { //절토일때
                const zGap = targetHeight - inclineHeight;
                inclineHeight = targetHeight + zGap;
                if (beforeHeight > inclineHeight) {
                    requiredResult.inclineCut += (beforeHeight - inclineHeight) * areaPerCell;
                }
            } else { //성토일때
                if (beforeHeight < inclineHeight) {
                    requiredResult.inclineFill += (inclineHeight - beforeHeight) * areaPerCell;
                }
            }
        }

        requiredResult.inclineAfter = requiredResult.inclineBefore + requiredResult.inclineFill - requiredResult.inclineCut;

        return requiredResult;
    }

    getResolutionMask() {
        if (!this.fixedResolution) return;
        if (!this.geometry) return;

        const geoMin = this.box.min;
        const geoMax = this.box.max;
        const geoCenter = {x: (geoMax.x + geoMin.x) / 2, y: (geoMax.y + geoMin.y) / 2};

        const width = geoMax.x - geoMin.x;
        const meterWidth = UMathEngine.getMeterDistanceByGooglePoints(
            {x:geoMin.x, y:geoCenter.y, z:0},
            {x:geoMax.x, y:geoCenter.y, z:0}
        )
        const meterWidthRatio = width / meterWidth;
        const unitResX = this.fixedResolution * meterWidthRatio;
        const segmentX = Math.ceil(width / unitResX);

        const height = geoMax.y - geoMin.y;
        const meterHeight = UMathEngine.getMeterDistanceByGooglePoints(
            {x:geoCenter.x, y:geoMin.y, z:0},
            {x:geoCenter.x, y:geoMax.y, z:0}
        )
        const meterHeightRatio = height / meterHeight;
        const unitResY = this.fixedResolution * meterHeightRatio;
        const segmentY = Math.ceil(height / unitResY);

        const resultMask = new Map();
        for (let y = 0; y < segmentY; y++) {
            const targetY = geoMin.y + y * unitResY + unitResY / 2;
            for (let x = 0; x < segmentX; x++) {
                const targetX = geoMin.x + x * unitResX + unitResX / 2;
                const coordinate = new __UNION3D__.jsts.geom.Coordinate(targetX, targetY, 0); //EPSG:3857
                const point = GEOMETRY_FACTORY.createPoint(coordinate);
                point.setSRID(3857);
                if (!this.geometry.contains(point)) {
                    continue;
                }

                const index = UMathEngine.getIndexXY(targetX, targetY, this.dataLevel, false, false);
                const indexKey = index[0] + '_' + index[1] + '_' + this.dataLevel;
                const dataTile = this.tileMap.get(indexKey);
                if (!dataTile) {
                    continue;
                }

                const shellX = Math.floor((targetX - dataTile.box[0]) / dataTile.dx);
                const shellY = Math.floor((dataTile.box[3] - targetY) / dataTile.dy);

                const mask = resultMask.get(dataTile) || {original: []};
                mask.original.push([shellX, shellY]);
                resultMask.set(dataTile, mask);
            }
        }

        if (!this._inclineEdit || !this.inclineGeometry)
            return resultMask;

        for (const tile of this.tiles) {
            for (let j = 0; j < tile.height; j++) {
                const targetY = (tile.box[3] - (j * tile.dy) - (tile.dy / 2));
                for (let i = 0; i < tile.width; i++) {
                    const targetX = i * tile.dx + tile.box[0] + (tile.dx / 2);
                    const coord = new __UNION3D__.jsts.geom.Coordinate(targetX, targetY, 0); //EPSG:3857
                    const point = GEOMETRY_FACTORY.createPoint(coord);
                    point.setSRID(3857);

                    if (!this.inclineGeometry.contains(point) || this.geometry.contains(point))
                        continue;

                    let mask = resultMask.get(tile);
                    if (!mask) mask = {original: [], incline: []};
                    else if (!mask.incline) mask.incline = [];

                    const worldCoord = this.drawArg.getGoogleToWorld(coord.x, coord.y);
                    mask.incline.push({tileIndex: {x: i, y: j}, worldCoord: worldCoord});
                    resultMask.set(tile, mask);
                }
            }
        }

        return resultMask;
    }

    /**
     * DEM 셀 중심이 편집 영역 내부인 표본의 마스크를 만듭니다.
     * 도형 경계 상자로 후보를 줄이고, 경계점은 제외합니다.
     *
     * @param {DemTile} tile 셀 중심과 해상도를 제공하는 DEM 타일
     * @returns {DemMask} 원본 영역과 선택적인 경사 영역의 표본 인덱스
     *
     * @ignore
     */
    getTileMask(tile) {
        /** @type {DemMask} */
        let mask = {original: []};

        if (!this.geometry) return mask;

        if (this._inclineEdit) {
            mask.incline = [];
        }

        const jsts = __UNION3D__.jsts;
        const originalLocator = new jsts.algorithm.locate.IndexedPointInAreaLocator(this.geometry);
        const inclineGeometry = this._inclineEdit ? this.inclineGeometry : undefined;
        const inclineLocator = inclineGeometry
            ? new jsts.algorithm.locate.IndexedPointInAreaLocator(inclineGeometry) : null;
        // JSTS 도형은 외부 선언이 없어 경계 조회에 필요한 식에서만 타입을 보완합니다.
        const envelope = (/** @type {any} */ (this.geometry)).getEnvelopeInternal().copy();
        if (inclineGeometry) envelope.expandToInclude((/** @type {any} */ (inclineGeometry)).getEnvelopeInternal());
        let minI = 0, minJ = 0, maxI = tile.width - 1, maxJ = tile.height - 1;
        const minX = envelope.getMinX(), minY = envelope.getMinY();
        const maxX = envelope.getMaxX(), maxY = envelope.getMaxY();
        if (tile.dx > 0 && tile.dy > 0
            && [tile.dx, tile.dy, tile.box[0], tile.box[3], minX, minY, maxX, maxY].every(Number.isFinite)) {
            // 셀 중심 환산의 반올림 오차로 경계 가까운 표본이 빠지지 않도록 한 셀 넓힙니다.
            minI = Math.max(0, Math.ceil((minX - tile.box[0]) / tile.dx - 0.5) - 1);
            maxI = Math.min(maxI, Math.floor((maxX - tile.box[0]) / tile.dx - 0.5) + 1);
            minJ = Math.max(0, Math.ceil((tile.box[3] - maxY) / tile.dy - 0.5) - 1);
            maxJ = Math.min(maxJ, Math.floor((tile.box[3] - minY) / tile.dy - 0.5) + 1);
        }
        const coord = new jsts.geom.Coordinate(0, 0, 0);
        const interior = jsts.geom.Location.INTERIOR;
        const halfDx = tile.dx / 2;
        const halfDy = tile.dy / 2;
        for (let j = minJ; j <= maxJ; j++) {
            const y = (tile.box[3] - (j * tile.dy) - halfDy);
            coord.y = y;
            for (let i = minI; i <= maxI; i++) {
                const x = i * tile.dx + tile.box[0] + halfDx;
                coord.x = x;
                if (originalLocator.locate(coord) === interior) {
                    mask.original.push([i, j]); //도형에 포함될경우 그리드 인덱스 저장
                } else if (inclineLocator && inclineLocator.locate(coord) === interior) {
                    const worldCoord = this.drawArg.getGoogleToWorld(x, y);
                    mask.incline?.push({tileIndex: {x: i, y: j}, worldCoord: worldCoord});
                }
            }
        }
        return mask;
    }

    /**
     * @param {Function | undefined} end
     * @param {Function | undefined} progressFunc
     */
    onLoadManager(end, progressFunc) {
        this.state = 'end';
        /** @type {VolumeResult} */
        const volume = {
            before: 0, //원본 부피
            after: 0, //편집된 부피
            cut: 0, //+ 절토
            fill: 0, //+ 성토,
            containShellCount: 0,
            averageHeight: 0,
            minHeight: 100000,
            maxHeight: -100000
        };
        if (this.fixedResolution) {
            const resultMask = this.getResolutionMask();
            if (!resultMask) {
                __GError__(this, '토공량 분석 중 오류가 발생 하였습니다.', '0421198');
                this._volumePromise?.reject(this);
                return;
            }

            const areaPerCell = Math.pow(this.fixedResolution, 2);
            for (const [tile, mask] of resultMask) {
                this.#calculateVolume(tile, mask, areaPerCell, volume);
                this.#calculateInclineVolume(tile, mask, tile.areaPerCell, volume);
            }
        } else {
            for (let i = 0; i < this.tiles.length; i++) {
                const tile = this.tiles[i];
                const mask = this.getTileMask(tile);
                this.#calculateVolume(tile, mask, tile.areaPerCell, volume);
                this.#calculateInclineVolume(tile, mask, tile.areaPerCell, volume);
            }
        }

        this.beforeVolume = volume.before;
        this.volume = volume.after;
        this.cutVolume = volume.cut;
        this.fillVolume = volume.fill;
        this.containShellCount = volume.containShellCount;
        if (volume.containShellCount > 0) {
            this.averageHeight = volume.averageHeight / volume.containShellCount;
            this.minHeight = volume.minHeight;
            this.maxHeight = volume.maxHeight;
        } else {
            // 분석 영역의 모든 표본이 NoData이면 NaN이나 초기 극값을 노출하지 않고 클라이언트 내부 NoData 약속값을 반환한다.
            this.averageHeight = UDEF.TERRAIN_NO_DATA;
            this.minHeight = UDEF.TERRAIN_NO_DATA;
            this.maxHeight = UDEF.TERRAIN_NO_DATA;
        }
        if (this._inclineEdit) {
            this.inclineBeforeVolume = volume.inclineBefore ?? 0;
            this.inclineVolume = volume.inclineAfter ?? 0;
            this.inclineShellCount = volume.inclineShellCount ?? 0;
        }
        if (defined(progressFunc))
            progressFunc.call(this);

        if (end !== undefined) end(this.volume);

        this._volumePromise?.resolve(this);
    }

    /** @return {boolean} */
    isDisposed() {
        return this._disposed;
    }

    /** @return {boolean} */
    isUseTexture() {
        return this._useTexture;
    }

    /**
     * 편집지형을 제거하는 함수
     */
    dispose() {
        const self = this;
        if (self._disposed) return;
        self._disposed = true;
        for (const texture of self.#terrainGpuTextures) GPU_BRUSH_PREVIEWS.get(texture)?.release();
        if (self.#terrainTextureFrame !== null) globalThis.cancelAnimationFrame?.(self.#terrainTextureFrame);
        self.#terrainTextureFrame = null;
        self.#terrainTextureDirty.length = 0;
        self.#releaseTerrainTexturePreviewBases();
        self.#terrainTexturePreviewTiles.clear();
        self._terrainParameterSetter = null;
        self.#editDefinition = null;
        self._textureReady?.reject(new UAbortError('편집지형 텍스처 준비 중 편집지형이 해제되었습니다.'));
        // 요청하지 않은 작업은 만들지 않고, 진행 중인 체적 요청만 실패로 완료합니다.
        this._volumePromise?.reject(new UAbortError('체적 계산 중 편집지형이 해제되었습니다.'));
        if (self._inclineEdit && self._inclineMesh) {
            self.drawArg._scene.remove(self._inclineMesh);
            self._inclineMesh.geometry.dispose();
            const materials = Array.isArray(self._inclineMesh.material) ? self._inclineMesh.material : [self._inclineMesh.material];
            for (const material of materials) material.dispose();
        }
        // 후처리 실패로 표시가 꺼져도 획득한 텍스처와 등록한 리스너는 반납해야 합니다.
        // 사용 설정이 아니라 실제 보유 자원을 기준으로 정리합니다.
        if (this._texture) {
            const layers = new Set([...self.#textureLayers, ...self.drawArg._app.getInstanceImageLayers()]);
            const rectangleIndex = self.#terrainTextureRecord?.region?.kind === 'rectangles'
                ? self.#terrainTextureIndex ?? undefined : undefined;
            for (let layer of layers) {
                INTERNAL.setTerrainTextureOwner(layer, self, undefined);
                const bounds = self.#terrainTextureRecord?.bounds ?? null;
                self.#invalidateTerrainTexturePreviewBases(layer, bounds);
                if (!self.#terrainTexturePreview) {
                    try { self.#invalidateCommittedTerrainTiles(layer, bounds, undefined, false, rectangleIndex); }
                    catch (error) { __GError__(self, `확정 편집 타일 확인 해제 실패: ${String(error)}`); }
                }
                const presentation = TERRAIN_TEXTURE_PRESENTATION.get(layer);
                if (presentation && presentation.owners.delete(self) && presentation.owners.size === 0) {
                    presentation.group.removeEventListener('childadded', presentation.onTileAdded);
                    TERRAIN_TEXTURE_PRESENTATION.delete(layer);
                }
                try {
                    layer.removeEventListener(U3dEvent.IMAGE.LOADED, self.getUid());
                    const restored = rectangleIndex ? new Set() : null;
                    /** @param {import('three').Object3D | undefined} object 복원할 영상 타일 */
                    const restore = object => {
                        if (!(object instanceof UMesh || object instanceof Mesh) || restored?.has(object)) return;
                        restored?.add(object);
                        try {
                            self.removeTexture(object, layer);
                        } catch (error) {
                            // 한 타일의 복원 실패로 나머지 타일과 공유 자원의 반납을 막지 않습니다.
                            __GError__(self, `편집지형 타일 텍스처 복원 실패: ${String(error)}`);
                        }
                    };
                    for (const key of layer.getCacheKeys()) restore(layer.getCacheByKey(key));
                    if (restored) {
                        // LOD 전환 동안 캐시에서 빠진 이전 메시가 표시 그룹에 남을 수 있습니다.
                        for (const tile of presentation?.group.children ?? []) restore(tile);
                    }
                } catch (error) {
                    __GError__(self, `편집지형 이미지 레이어 정리 실패: ${String(error)}`);
                }
            }

            if (self._textureUrl && CustomLand.textureCache.has(self._textureUrl)) {
                const textureCache = CustomLand.textureCache.get(self._textureUrl);
                if (--textureCache.count === 0) {
                    textureCache.texture.dispose();
                    CustomLand.textureCache.delete(self._textureUrl);
                }
            }

            self._texture = undefined;
        }

        self.#textureLayers.clear();
        self.#terrainTextureRecord = null;
        self.#terrainTextureIndex = null;
        self.dataLayer = undefined;
        self.drawArg._app.changeUpdate();
    }

    /**
     * 편집된 지형의 id를 반환하는 함수
     * @return {string} 편집 지형 ID
     */
    getId() {
        return this.id;
    }

    /**
     * 편집된 지형의 고유 id를 반환하는 함수
     * @return {string} 편집 지형 고유 ID
     */
    getUid() {
        return this.uuid;
    }

    /**
     * 편집된 지형의 중심점을 반환하는 함수
     * @return {WorldPositionVector3} 편집 지형 중심점
     */
    getCenter() {
        return this.center;
    }

    /**
     * 편집된 지형의 이름을 반환하는 함수
     * @return {string} 편집 지형 이름
     */
    getName() {
        return this.name;
    }

    /**
     * 편집된 지형의 높이를 반환하는 함수
     * @return {number} 편집 지형 높이
     */
    getHeight() {
        if (this._terrainEditId === null) return this.height;
        return this.#editDefinition?.operation.height ?? this.height;
    }

    /**
     * 편집된 지형의 기울기(Incline Rate)를 반환하는 함수
     * @return {number} 편집 지형 기울기
     */
    getInclineRate() {
        return this._inclineRate;
    }

    /**
     * 편집된 지형의 경사면 영역(Incline Box)을 반환하는 함수
     * @return {import('three').Box3 | undefined} Incline Box
     */
    getInclineBox() {
        return this._inclineBox;
    }

    /**
     * 편집된 지형의 경사면 분석 여부를 반환하는 함수
     * @return {boolean} 경사면 분석 여부
     */
    getInclineEdit() {
        return this._inclineEdit;
    }

    /**
     * 편집된 지형의 내부 경사면 분석 여부를 반환하는 함수
     * @return {boolean} 경사면 분석 여부
     */
    isInsideIncline() {
        return this._insideIncline;
    }

    /**
     * 편집된 지형의 바운딩박스 정보 반환
     * @return {import('@union3d/core/UBox3').UBox3 | undefined} 바운딩박스 정보
     *
     * @example
     * {
     *     max: {x: number, y: number, z: number},
     *     min: {x: number, y: number, z: number},
     *     _center: {x: number, y: number, z: number, isVector3: Boolean}
     *     geoVertex: [
     *         {x: number, y: number, z: number},
     *         {x: number, y: number, z: number},
     *         ...
     *     ]
     * }
     */
    getBox() {
        return this.box;
    }

    /**
     * 평탄한 사각 편집의 덮어쓰기 순서를 최적화할 수 있는지 판정합니다. <br>
     * 조회 함수가 재정의된 객체는 호출 순서에 영향을 받을 수 있어 최적화에서 제외합니다.
     *
     * @returns {boolean | null} 기본 평탄 사각형이면 true, 그 밖의 기본 편집이면 false, 조회 함수가 재정의됐으면 null
     *
     * @ignore
     */
    _getFlatOverwriteMode() {
        const native = CustomLand.prototype;
        if (this.getBox !== native.getBox || this.getHeight !== native.getHeight
            || this.getInclineEdit !== native.getInclineEdit || this.getInclineBox !== native.getInclineBox
            || this.getInclineZValue !== native.getInclineZValue) return null;
        if (this._inclineEdit || !Number.isFinite(this.height)) return false;
        const points = this.box?.geoVertex;
        if (!points || (points.length !== 4 && points.length !== 5)) return false;
        for (const point of points) {
            if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return false;
        }
        const [a, b, c, d] = points;
        if (points.length === 5 && (points[4].x !== a.x || points[4].y !== a.y)) return false;
        return a.x === d.x && b.x === c.x && a.y === b.y && c.y === d.y
            && a.x !== b.x && a.y !== d.y;
    }

    clone() {
    }

    /** @param {CustomLandCO} [legacyInput] 외곽선 준비 과정에서 바뀌기 전의 편집 입력 */
    #prepareEditDefinition(legacyInput) {
        const input = legacyInput ?? this.#getParameter(CustomLand.prototype.getVertex.call(this));
        // 형상을 준비할 때 월드 좌표의 영역과 연산도 저장해 등록 시 다시 계산하지 않습니다.
        this.#editDefinition = INTERNAL.buildEditDefinition(this, input);
    }

    /**
     * 형상을 준비하거나 편집기에 연결할 때 보관한 정의를 반환합니다.
     * 정의가 갱신되기 전에는 같은 객체를 반환합니다. 하위 객체와 배열은 공유 참조이므로 읽기 전용으로 사용합니다.
     *
     * @returns {Readonly<CustomLandEditDefinition>} 최상위 속성이 고정된 편집 정의
     * @throws {Error} 외곽선 또는 사면 메시가 준비되지 않았거나 지형이 해제된 경우
     */
    getEditDefinition() {
        if (this._disposed) throw new UAbortError('해제된 편집지형의 편집 정의를 조회할 수 없습니다.');
        if (!this.#editDefinition) throw new Error('편집 영역 또는 사면 메시지가 준비되지 않았습니다.');
        return this.#editDefinition;
    }

    /**
     * 편집 지형의 파라미터를 반환합니다. 저장할 위경도 좌표는 geoVertex로 제공합니다.
     * @return {CustomLandCO} 편집 지형 Parameter
     *
     * @example
     * {
     *     name: string,
     *     height: number,
     *     inclineEdit: boolean,
     *     inclineRate : number,
     *     geoVertex: array,
     *     insideIncline: boolean,
     *     insidePrecision: number,
     *     useTexture: boolean,
     *     textureUrl: string
     * }
     */
    getParameter() {
        return this.#getParameter(this.getVertex());
    }

    /**
     * @param {Array<GeoPosition>} geoVertex 저장할 위경도 외곽선
     * @returns {CustomLandCO} 편집 지형의 현재 파라미터
     */
    #getParameter(geoVertex) {
        return {
            id: this.id,
            name: this.name,
            height: CustomLand.prototype.getHeight.call(this),
            inclineEdit: this._inclineEdit,
            inclineRate: this._inclineRate,
            insideIncline: this._insideIncline,
            insidePrecision: this._insidePrecision,
            geoVertex,
            useTexture: this._useTexture,
            textureUrl: this._textureUrl
        };
    }

    /**
     * 편집 외곽선의 위경도 좌표를 조회합니다.
     * @returns {Array<GeoPosition>} 현재 위경도 좌표
     */
    get geoVertex() {
        return this.#geoVertex;
    }

    /**
     * 편집 외곽선의 위경도 좌표를 바꿉니다.
     * @param {Array<GeoPosition>} value 새 위경도 좌표
     */
    set geoVertex(value) {
        this.#geoVertex = value;
        if (!this._disposed && this._terrainEditId === null) this.#prepareEditDefinition();
    }

    /** @return {Array<GeoPositionVector3>} */
    getVertex() {
        if (this._inclineEdit && this._insideIncline && this.oriVertex) {
            return this.oriVertex;
        }
        return /** @type {Array<GeoPositionVector3>} */ (this.#geoVertex);
    }

    /**
     * @param {CustomLandCO} parameter
     *
     * @example
     * {
     *     id : string,
     *     name : string,
     *     height : number,
     *     vertex : array,
     *     geoVertex: array,
     *     insideIncline: boolean,
     *     insidePrecision: number,
     *     useTexture: boolean,
     *     textureUrl: string
     * }
     *
     * @ignore
     */
    setParameter(parameter) {
        if (this._disposed) throw new UAbortError('해제된 편집지형은 수정할 수 없습니다. 분석에서 현재 객체를 다시 조회하십시오.');
        parameter = CustomLand._normalizeGeoVertexOptions(parameter);
        if (this._terrainParameterSetter) {
            this._terrainParameterSetter(parameter);
            return;
        }
        this.id = defaultValue(parameter.id, Guid());
        this.name = defaultValue(parameter.name, this.id);
        this.height = defaultValue(parseFloat(/** @type {string} */ (parameter.height)), 0);
        this.vertex = defaultValue(parameter.vertex, []);
        this.#geoVertex = defaultValue(parameter.geoVertex, []);
        this.box = defaultValue(parameter.box, undefined);
        this.center = defaultValue(parameter.center, undefined);
        this.geoCenter = defaultValue(parameter.geoCenter, undefined);
        this._inclineEdit = defaultValue(parameter.inclineEdit, false);
        this._inclineRate = defaultValue(parseFloat(/** @type {string} */ (/** @type {unknown} */ (parameter.inclineRate))), 1);
        this._insideIncline = defaultValue(parameter.insideIncline, false);
        this._insidePrecision = defaultValue(parseFloat(/** @type {string} */ (/** @type {unknown} */ (parameter.insidePrecision))), 10);
        this._useTexture = defaultValue(parameter.useTexture, true);
        this._textureUrl = defaultValue(parameter.textureUrl, CustomLand.textureDefaultUrl);
        this.#prepareEditDefinition();
    }

    /**
     * 편집된 지형의 높이를 수정하는 함수
     * @param {number} height 수정할 높이
     * @throws {import('@union3d/error/UAbortError').UAbortError} 이 객체가 이미 교체·제거된 경우
     */
    setLandHeight(height) {
        if (this._disposed) throw new UAbortError('해제된 편집지형은 수정할 수 없습니다. 분석에서 현재 객체를 다시 조회하십시오.');
        if (this._terrainParameterSetter) {
            this._terrainParameterSetter({...this.getParameter(), height});
            return;
        }
        this.height = height;
        if (this.box) this.box.getCenter(this.box._center);
        this.#prepareEditDefinition();
        this.drawArg._app.updateHeightLayers(this.box);
    }

    /**
     * 편집 지형의 체적을 계산하고 결과가 저장된 객체로 완료합니다. <br>
     * 최초 호출에서 계산을 시작하며, 반복 호출은 같은 Promise를 반환합니다.
     *
     * @param {Function} [progressFunc]
     * @return {Promise<CustomLand>}
     */
    getVolume(progressFunc) {
        const self = this;
        if (self._disposed) return Promise.reject(new UAbortError('해제된 편집지형의 체적을 계산할 수 없습니다.'));
        if (!self._volumePromise) {
            self._volumePromise = deferredPromise();
            try {
                if (self._disposed) throw new UAbortError('해제된 편집지형의 체적을 계산할 수 없습니다.');
                if (!defined(self.url)) throw new Error('체적 계산에 사용할 고도 데이터 URL이 없습니다.');
                if (self._inclineEdit) {
                    self.inclineGeometry = buildJSTSPolygon(/** @type {Array<GeoPosition>} */ (self._inclineGeoVertex));
                }
                self.geometry = buildJSTSPolygon(self.#geoVertex);
                self._loadDem(self.url, undefined, undefined, undefined, progressFunc);
            } catch (error) {
                self._volumePromise.reject(error);
            }
        }
        return self._volumePromise;
    }

    /**
     * 편집지형의 부피 차이를 반환 하는 함수 (토공량) <br/>
     * 원본 부피 - 편집 부피
     * @return {number}
     */
    getDifference() {
        return this.beforeVolume - this.volume;
    }

    /**
     * 편집지형의 경사면 부피 차이를 반환 하는 함수 (토공량) <br/>
     * 원본 부피 - 편집 부피
     * @return {number}
     */
    getInclineDifference() {
        let result = 0;

        if (this._inclineEdit) {
            result = this.inclineBeforeVolume - this.inclineVolume;
        }
        return result;
    }

    /**
     * @param {import('three').Mesh | import('@union3d/core/mesh/UMesh').UMesh} object
     */
    changeTexture(object) {
        if (this.isDisposed()) return;

        const mesh = /** @type {import('three').Mesh} */((/** @type {any} */(object)).data || object);
        const planeGeom = /** @type {import('@union3d/geometry/UPlaneBufferGeometry.js').UPlaneBufferGeometry} */(mesh.geometry);
        if (mesh.geometry && this.isInclude(planeGeom)) {
            this._changeImage(mesh);
        }
    }

    /**
     * @param {import('three').Mesh | import('@union3d/core/mesh/UMesh').UMesh} object
     * @param {import('@U3dLayer').U3dLayer} layer
     */
    removeTexture(object, layer) {
        const mesh = /** @type {import('three').Mesh} */((/** @type {any} */(object)).data || object);
        const planeGeom = /** @type {import('@union3d/geometry/UPlaneBufferGeometry.js').UPlaneBufferGeometry} */(mesh.geometry);
        if (!defined(planeGeom) || !this.isInclude(planeGeom)) return;
        const record = this.#terrainTextureRecord;
        if (this.#terrainTextureIndex && record && (record.operation.kind === 'brush' || record.region?.kind === 'rectangles')
            && this.changeTexture === CustomLand.prototype.changeTexture && this._changeImage === CustomLand.prototype._changeImage) {
            const mapping = this.#getTileTextureMapping(mesh);
            if (mapping) {
                const shapes = INTERNAL.queryTerrainTextureShapes(this.#terrainTextureIndex, mapping.bounds);
                // 편집의 외접 범위에만 걸린 타일에는 복원할 도형 픽셀이 없습니다.
                if (shapes.length === 0) {
                    const material = /** @type {CustomLandTextureMaterial} */ (mesh.material);
                    const output = material?.map && this.#getCompositeContext(material.map, material);
                    const saved = output && COMMITTED_TERRAIN_BACKGROUNDS.get(output.canvas);
                    const removed = saved && saved.edits.find(edit => edit.owner === this);
                    if (saved && removed && output) {
                        // 픽셀이 바뀌지 않는 타일에서 삭제한 획의 참조만 정리합니다.
                        if (removed.record === record) saved.edits = saved.edits.filter(edit => edit !== removed);
                        else COMMITTED_TERRAIN_BACKGROUNDS.delete(output.canvas);
                    }
                    return;
                }
            }
        }
        this.#restoreTileTexture(mesh, layer);
    }

    /**
     * 보관한 원본을 복원한 뒤 해당 타일에 남은 편집의 합성을 요청합니다.
     *
     * @param {import('three').Mesh} mesh 대상 타일 메시
     * @param {import('@U3dLayer').U3dLayer} layer 타일의 이미지 레이어
     * @returns {boolean} 원본을 복원했는지 여부
     */
    #restoreTileTexture(mesh, layer) {
        const mat = /** @type {import('three').MeshBasicMaterial & {_oriMap: (import('three').Texture | undefined)}} */ (mesh.material);
        if (!mat?._oriMap || !mat.map) return false;
        if (mat.map !== mat._oriMap) {
            const composite = COMPOSITE_TEXTURES.get(mat.map);
            if (composite) {
                COMMITTED_TERRAIN_BACKGROUNDS.delete(composite.context.canvas);
                COMPOSITE_TEXTURES.delete(mat.map);
                mat.map.dispose();
            }
        }
        mat.map = mat._oriMap;
        delete mat._oriMap;
        if (this.#terrainTextureRecord) {
            const geometry = /** @type {import('@union3d/geometry/UPlaneBufferGeometry').UPlaneBufferGeometry} */ (mesh.geometry);
            for (const owner of INTERNAL.queryTerrainTextureOwners(layer, geometry)) {
                try { owner.changeTexture(mesh); }
                catch (error) { __GError__(owner, `편집지형 타일 텍스처 재합성 실패: ${String(error)}`); }
            }
        } else {
            layer.dispatchEvent({type: U3dEvent.IMAGE.LOADED, data: mesh});
        }
        return true;
    }

    /**
     * @param {import('@union3d/geometry/UPlaneBufferGeometry.js').UPlaneBufferGeometry} geometry
     * @return {boolean}
     */
    isInclude(geometry) {
        if (this.#terrainTextureRecord) {
            return INTERNAL.intersectsTerrainTexture(geometry, this.#terrainTextureRecord.bounds);
        }
        const planeGeom = /** @type {import('@union3d/geometry/UPlaneBufferGeometry.js').UPlaneBufferGeometry} */ (geometry);
        if (planeGeom.getCustomBox(this._terrainEditId ?? this.id))
            return true;

        let boundingBox;
        if (planeGeom.getOffsetBox)
            boundingBox = planeGeom.getOffsetBox();
        else
            boundingBox = geometry.boundingBox;

        if (this.getInclineEdit() && intersectBoxXY(/** @type {import('three').Box3} */ (this.getInclineBox()), boundingBox)) {
            return true;
        } else if (intersectBoxXY(/** @type {import('three').Box3} */ (this.getBox()), boundingBox)) {
            return true;
        }

        return false;
    }

    /**
     * @param {import('three').Mesh} mesh
     */
    _changeImage(mesh) {
        const self = this;
        if (!self.isUseTexture()) return;
        const mat = /** @type {CustomLandTextureMaterial} */ (mesh.material);
        if (!mesh || !mat || !mat.map || !mat.map.image) {
            return;
        }
        const mapping = this.#getTileTextureMapping(mesh);
        if (!mapping) return;
        const gpu = GPU_BRUSH_PREVIEWS.get(mat.map);
        if (gpu) {
            gpu.release();
            if (gpu.tile && this.#restoreTerrainGpuCanvas(gpu.owner, mat.map, mat, mapping) && gpu.owner === this) return;
        }
        const {bounds, imageRect} = mapping;
        const textureShapes = self.#terrainTextureIndex ? INTERNAL.queryTerrainTextureShapes(self.#terrainTextureIndex, bounds) : null;
        if (textureShapes?.length === 0) return;

        const meshTexture = mat.map;
        const meshImage = /** @type {CanvasImageSource & {_imageFlipY: (boolean | undefined)}} */ (meshTexture.image);
        const landImage = /** @type {import('three').Texture} */ (self._texture).image;
        const output = self.#terrainTextureRecord ? this.#getCompositeContext(meshTexture, mat) : null;
        const scratch = output ? INTERNAL.getTerrainTextureScratch(OL_SIZE) : null;
        if (output && scratch && self.#terrainTextureRecord) {
            const pixels = INTERNAL.getTerrainTextureDirtyRect(imageRect, self.#terrainTextureRecord.bounds, OL_SIZE);
            if (pixels) {
                const dirty = [pixels];
                if (INTERNAL.paintTerrainTextureRegion(output, scratch, dirty, meshImage, landImage,
                    context => this.#appendTileTexturePath(context, imageRect, textureShapes))) this.#updateCompositeTexture(meshTexture, dirty);
                return;
            }
        }

        const canvas0 = document.createElement('canvas');
        canvas0.width = OL_SIZE;
        canvas0.height = OL_SIZE;
        const context = canvas0.getContext('2d');
        if (!context) return;
        context.beginPath();
        if (!this.#appendTileTexturePath(context, imageRect, textureShapes)) return;
        if (meshImage instanceof ImageBitmap && !meshImage._imageFlipY) {
            context.translate(0, canvas0.height);
            context.scale(1, -1);
        }

        context.fill();
        context.globalCompositeOperation = "source-atop";
        if (landImage.height === 0 || landImage.width === 0) landImage.close();
        else context.drawImage(landImage, 0, 0, OL_SIZE, OL_SIZE);
        context.globalCompositeOperation = "destination-atop";
        context.drawImage(meshImage, 0, 0, OL_SIZE, OL_SIZE);

        const texture = new UCanvasTexture(canvas0);
        if (!mat._oriMap) mat._oriMap = meshTexture;
        (/** @type {CanvasImageSource & {_imageFlipY: (boolean | undefined)}} */ (texture.image))._imageFlipY = true;
        COMPOSITE_TEXTURES.set(texture, {material: mat, base: mat._oriMap, context});
        this.#updateCompositeTexture(texture);
        mat.map = texture;
        if (meshTexture !== mat._oriMap && COMPOSITE_TEXTURES.delete(meshTexture)) meshTexture.dispose();
    }

    /**
     * @param {import('three').Texture} texture 현재 재질에 연결된 맵
     * @param {CustomLandTextureMaterial} material 해당 타일의 재질
     * @returns {CanvasRenderingContext2D | null} 편집기가 소유한 재사용 가능 캔버스 문맥
     */
    #getCompositeContext(texture, material) {
        if (!(texture instanceof UCanvasTexture) || texture._disposed || texture._closed) return null;
        const composite = COMPOSITE_TEXTURES.get(texture);
        if (!composite || composite.material !== material || composite.base !== material._oriMap) return null;
        const canvas = composite.context.canvas;
        return canvas === texture.image && canvas.width === OL_SIZE && canvas.height === OL_SIZE ? composite.context : null;
    }

    /**
     * 변경 픽셀을 현재 GPU 텍스처에 반영할 수 없으면 캔버스 전체를 렌더러에 맡깁니다.
     *
     * @param {import('three').Texture} texture 변경된 타일 텍스처
     * @param {ReadonlyArray<CustomLandTexturePixelRect>} [dirty] 기존 타일에서 다시 그린 픽셀 범위
     */
    #updateCompositeTexture(texture, dirty) {
        const app = this.drawArg._app;
        if (app.getImproveValue() > UDEF.IMPROVE_TEXTURE_LEVEL['none']) UDEF.setTextureImprovement(texture, app._renderer);
        else {
            texture.anisotropy = 1;
            UDEF.noResizeTexture(texture);
        }
        // 첫 표시나 GPU 상태가 달라졌을 때는 같은 원본 캔버스에서 전체 내용을 올립니다.
        if (!dirty || !INTERNAL.uploadTerrainTextureRegions(app._renderer, texture, dirty)) texture.needsUpdate = true;
    }

    /**
     * @param {import('three').Mesh} mesh 영상 타일
     * @returns {{bounds: Array<number>, imageRect: import('@UGeoRect').UGeoRect, level: number} | null} 타일의 월드 경계와 픽셀 좌표 변환
     */
    #getTileTextureMapping(mesh) {
        const tileinfo = mesh.userData.tileinfo;
        if (!tileinfo?.rectangle || !Number.isFinite(tileinfo.level)) return null;
        const center = tileinfo.rectangle.centerMap();
        const [x, y] = UMathEngine.getIndexXY(center.x, center.y, tileinfo.level, false, false);
        const bounds = UMathEngine.TileBounds(x, y, tileinfo.level);
        const imageRect = UMathEngine.createUGeoRect(bounds[0], bounds[1], bounds[2], bounds[3], OL_SIZE, OL_SIZE, UDEF.GOOGLE);
        return {bounds, imageRect, level: tileinfo.level};
    }

    /**
     * @param {CanvasRenderingContext2D} context 새 경로를 작성할 문맥
     * @param {import('@UGeoRect').UGeoRect} imageRect 타일 월드 좌표 변환
     * @param {Array<CustomLandTerrainTextureShape> | null} shapes 이미 좁힌 도형, 일반 편집이면 null
     * @returns {boolean} 합성할 경로 존재 여부
     */
    #appendTileTexturePath(context, imageRect, shapes) {
        if (shapes) return INTERNAL.appendTerrainTexturePath(context, imageRect, shapes);
        let vertices = this.textureGeoVertex || this.#geoVertex;
        if (this.getInclineEdit()) vertices = this._drawGeoVertex.length > 0 ? this._drawGeoVertex : this._inclineGeoVertex;
        const imagePoint = new UGPoint();
        for (let i = 0; i < vertices.length; i++) {
            const vertex = vertices[i];
            imageRect.MapToPoint(UMathEngine.getGeographicToGoogle(vertex.x, vertex.y, 0), imagePoint);
            if (i === 0) context.moveTo(imagePoint.x, imagePoint.y);
            else context.lineTo(imagePoint.x, imagePoint.y);
        }
        context.closePath();
        return true;
    }

    /**
     * @param {string} baseUrl
     * @param {Function | undefined} start
     * @param {Function | undefined} end
     * @param {Function | undefined} progress
     * @param {Function | undefined} progressFunc
     */
    _loadDem(baseUrl, start, end, progress, progressFunc) {
        const tiles = this._getTiles();
        const manager = new LoadingManager();
        const editVersion = this._terrainEditVersion;
        const volumePromise = this._volumePromise;
        let hasLoadError = false;
        manager.onStart = this._onStartManager.bind(this, start);
        manager.onLoad = () => {
            if (this._disposed || editVersion !== this._terrainEditVersion) return;
            if (hasLoadError) {
                // 일부 타일만으로 계산한 체적은 정상 결과처럼 사용할 수 없으므로 전체 요청이 정리된 뒤 분석을 실패로 완료한다.
                this.state = 'end';
                this._volumePromise?.reject(this);
                return;
            }
            this.onLoadManager(end, progressFunc);
        };
        manager.onProgress = this._onProgressManager.bind(this, progress);
        manager.onError = this._onErrorManager.bind(this);

        // URL은 CustomLand가 직접 조립하지 않는다. 프록시, 압축, UMF 버전 및 캐시 정책은 선택된 고도 레이어가 소유한다.
        void baseUrl;
        const dataLayer = this.dataLayer;
        if (!defined(dataLayer) || typeof dataLayer._getHeightTilePayload !== 'function') {
            const error = new Error('CustomLand height data layer is unavailable.');
            this._onError(String(error));
            this._volumePromise?.reject(this);
            return;
        }

        if (tiles.length === 0) {
            this.onLoadManager(end, progressFunc);
            return;
        }

        for (let i = 0; i < tiles.length; i++) {
            const tile = tiles[i];
            const requestName = tile.z + '/' + tile.x + '/' + tile.reverseY + '.umf';
            manager.itemStart(requestName);

            // U3dHeightXYZLayer가 활성 타일 캐시와 분석용 LRU를 먼저 조회하므로 화면에 이미 사용 중인 UMF는 재요청하지 않는다.
            // 동기 로더 예외와 최종 체적 계산 예외도 반환한 Promise로 전달합니다.
            Promise.resolve().then(() => dataLayer._getHeightTilePayload(tile.x, tile.y, tile.z))
                .then((/** @type {U3dHeightTilePayload} */ payload) => {
                    if (this._disposed || editVersion !== this._terrainEditVersion) return;
                    this._onLoad(tile, payload);
                })
                .catch((/** @type {unknown} */ error) => {
                    if (this._disposed || editVersion !== this._terrainEditVersion) return;
                    hasLoadError = true;
                    this._onError(error instanceof Error ? error.message : String(error));
                    manager.itemError(requestName);
                })
                .finally(() => {
                    manager.itemEnd(requestName);
                }).catch(error => volumePromise?.reject(error));
        }
    }

    /**
     * @param {Function | undefined} start
     * @param {string} url
     * @param {number} loaded
     * @param {number} total
     */
    _onStartManager(start, url, loaded, total) {
        //부피계산 결과 제거
        this.tiles = [];
        this.volume = 0;
        this.test = 0;
        this.state = 'loading';
        if (start !== undefined) {
            start(url, loaded, total);
        }
    }

    /**
     * @param {Function | undefined} progress
     * @param {string} url
     * @param {number} loaded
     * @param {number} total
     */
    _onProgressManager(progress, url, loaded, total) {
        let msg = 'Loading file: ' + url + '.\nLoaded ' + loaded + ' of ' + total + ' files.';
        // console.log(msg);
        if (progress !== undefined) {
            progress(msg, url, loaded, total);
        }
    }

    /**
     * @param {string} url
     */
    _onErrorManager(url) {
        this.state = 'end';
        console.warn('There was an error loading ' + url);
    }

    /**
     * @param {DemTile} tile
     * @param {U3dHeightTilePayload} payload
     */
    _onLoad(tile, payload) {
        tile.data = payload.data;
        tile.heightScale = payload.header?.scale ?? this.heightScale;
        tile.heightOffset = payload.header?.offset ?? this.heightOffset;
        tile.noData = payload.header?.noData;
        tile.width = payload.header?.width ?? this.dataLayer?._width ?? Math.sqrt(tile.data.length);
        tile.height = payload.header?.height ?? this.dataLayer?._height ?? Math.sqrt(tile.data.length);

        if (!Number.isInteger(tile.width) || tile.width <= 0
            || !Number.isInteger(tile.height) || tile.height <= 0
            || tile.width * tile.height !== tile.data.length)
            throw new Error('customland -- data is null!');

        // 기존 내부/외부 참조의 호환성을 위해 size에는 X축 표본 수를 유지한다.
        tile.size = tile.width;
        tile.areaPerCell = getTileArea(tile);
        tile.dx = Math.abs(tile.box[2] - tile.box[0]) / tile.width;
        tile.dy = Math.abs(tile.box[3] - tile.box[1]) / tile.height;
        this.tiles.push(tile);
        this.tileMap.set(tile.x + '_' + tile.y + '_' + tile.z, tile);
    }

    /**
     * @param {ProgressEvent} e
     */
    _onProgress(e) {
        // let progress = e.loaded + '/' + e.total;
        // console.log(progress);
    }

    /**
     * @param {ErrorEvent | string} e
     */
    _onError(e) {
        console.warn('There was an error loading :', e);
    }

    /**
     * @param {ProgressEvent | string} e
     */
    _onAbort(e) {
        console.warn('There was an abort loading :', e);
    }

    /**
     * CustomLand에 포함되는 타일정보 리턴
     * @return {Array<DemTile>} tiles
     *
     * @ignore
     */
    _getTiles() {
        const self = this;
        let z = self.dataLevel || DEFAULT_DATA_LEVEL;
        __GInfo__(self, `'${self.dataLayer.getName()}' 레이어의 maxlevel 인 ${self.dataLevel} 레벨 자료 분석을 진행합니다.`, '8432251');
        let geoMin;
        let geoMax;
        if (this._inclineEdit) {
            geoMin = this._inclineBox.min;
            geoMax = this._inclineBox.max;
        } else {
            geoMin = this.box.min;
            geoMax = this.box.max;
        }
        let minIndex = UMathEngine.getIndexXY(geoMin.x, geoMin.y, z, false, false);
        let maxIndex = UMathEngine.getIndexXY(geoMax.x, geoMax.y, z, false, false);
        /** @type {Array<DemTile>} */
        let ary = [];
        for (let y = minIndex[1]; y < maxIndex[1] + 1; y++) {
            for (let x = minIndex[0]; x < maxIndex[0] + 1; x++) {
                const bound = mercator.TileBounds(x, y, z);
                ary.push(/** @type {DemTile} */ (/** @type {unknown} */ ({
                    box: bound,
                    x: x,
                    y: y,
                    z: z,
                    reverseY: Math.pow(2, z) - y - 1
                })));
            }
        }
        return ary;
    }
}

/**
 * 타일그리드의 한 셀당 면적 계산하여 리턴
 * @param {DemTile} tile
 * @return {number}
 *
 * @ignore
 */
function getTileArea(tile) {
    const width = UMathEngine.getMeterDistanceByGooglePoints(
        {x:tile.box[0],y:tile.box[1],z:0},
        {x:tile.box[2],y:tile.box[1],z:0},
    );
    const height = UMathEngine.getMeterDistanceByGooglePoints(
        {x:tile.box[0],y:tile.box[1],z:0},
        {x:tile.box[0],y:tile.box[3],z:0},
    );
    return (width / tile.width) * (height / tile.height);
}

/**
 * @param {Array<GeoPosition>} points
 * @return {{contains: (point: object) => boolean, setSRID: (srid: number) => void}} jsts polygon
 */
function buildJSTSPolygon(points) {
    let coords = [];
    let factory = new __UNION3D__.jsts.geom.GeometryFactory();
    for (let i = 0; i < points.length; i++) {
        let c = (/** @type {{proj: {transform: (coord: Array<number>, source: string, dest: string) => Array<number>}}} */(ol)).proj.transform([points[i].x, points[i].y], 'EPSG:4326', 'EPSG:3857');

        c = new __UNION3D__.jsts.geom.Coordinate(c[0], c[1], 0);
        coords.push(c);
    }
    coords.push(coords[0]);
    // let polygon = new ol.geom.Polygon([coords]);
    // return new jsts.io.OL3Parser().read(polygon);
    let polygon = factory.createPolygon(coords);
    polygon.setSRID(3857);
    return polygon;
}

/**
 * @param {import('three').Box3 | undefined | null} box1
 * @param {import('three').Box3 | undefined | null} box2
 * @return {boolean}
 */
function intersectBoxXY(box1, box2) {
    if(!defined(box1) || !defined(box2)) return false;

    return box1.max.x >= box2.min.x && box1.min.x <= box2.max.x &&
        box1.max.y >= box2.min.y && box1.min.y <= box2.max.y;
}

export {CustomLand};
