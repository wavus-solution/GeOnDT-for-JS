// 편집기 Runner도 먼저 준비된 SDK의 동일한 파일 가져오기 기능을 사용합니다.
export const quickFiles = GeOnDT.loader.UFileImporter;

/**
 * @param {number} [limit=33554432] 이 뷰어의 PBF 재사용 타일 캐시 한도(바이트)
 * @returns {object} 화면 밖 항목을 먼저 정리하는 공유 캐시
 */
export function createPbfTileCacheBudget(limit = 32 * 1024 * 1024){
    const entries = new Set();
    const preferred = Math.floor(limit * 0.8);
    let used = 0;

    /** 용량이 부족할 때 모든 레이어에서 화면 밖의 오래된 항목을 먼저 제거합니다. */
    function trim(requested){
        const protectedByCache = new Map();
        for(const entry of Array.from(entries)){
            if(used + requested <= preferred) break;
            if(!entries.has(entry)) continue;
            const {owner, key} = entry;
            if(!protectedByCache.has(owner)) protectedByCache.set(owner, owner.protectedKeys());
            if(!protectedByCache.get(owner).has(key) && owner.evict?.(key) !== false && entries.has(entry)) owner.cache.delete(key);
        }
    }

    return {
        getState(){return {bytes: used, limit};},
        /**
         * @param {object} cache SDK가 소유한 비어 있는 LRU 캐시
         * @param {() => Set<string>} protectedKeys 현재 화면과 전환에 필요한 타일 키
         * @param {(key:string) => (void | boolean)} [evict] 화면 밖 타일의 추가 해제
         * @returns {() => void} 등록 해제
         */
        register(cache, protectedKeys, evict){
            if(cache.length()) throw new Error('PBF 타일을 표시하기 전에 캐시를 연결해주세요.');
            const owner = {cache, protectedKeys, evict};
            const owned = new Map();
            const methods = {get: cache.get, put: cache.put, delete: cache.delete, clear: cache.clear};
            const capacity = cache.capacity;
            cache.capacity = cache.remainsCapacity = limit;
            cache.get = key => {
                const value = methods.get.call(cache, key);
                const entry = owned.get(key);
                if(entry){entries.delete(entry); entries.add(entry);}
                return value;
            };
            cache.delete = key => {
                const entry = owned.get(key);
                if(entry){entries.delete(entry); owned.delete(key); used -= entry.bytes;}
                return methods.delete.call(cache, key);
            };
            cache.clear = () => {
                for(const entry of owned.values()){entries.delete(entry); used -= entry.bytes;}
                owned.clear();
                return methods.clear.call(cache);
            };
            cache.put = (key, value) => {
                const bytes = Number(value.byteLength) > 0 ? Number(value.byteLength) : cache.unitByteLength;
                cache.delete(key);
                if(bytes <= limit && used + bytes > preferred) trim(bytes);
                if(used + bytes > limit){
                    cache.deleteCallback?.(key, value);
                    return false;
                }
                if(!methods.put.call(cache, key, value)) return false;
                const entry = {owner, key, bytes};
                owned.set(key, entry); entries.add(entry); used += bytes;
                return true;
            };
            let registered = true;
            return () => {
                if(!registered) return;
                registered = false;
                try {cache.clear();}
                finally {
                    Object.assign(cache, methods);
                    cache.capacity = cache.remainsCapacity = capacity;
                }
            };
        }
    };
}

function fileHandle(entry){
    return {kind: 'file', name: entry.name, getFile: () => new Promise((resolve, reject) => entry.file(resolve, reject))};
}

function directoryHandle(entry){
    const lookup = (method, name) => new Promise((resolve, reject) => entry[method](name, {create: false}, resolve, reject));
    return {
        kind: 'directory',
        name: entry.name,
        async getFileHandle(name){return fileHandle(await lookup('getFile', name));},
        async getDirectoryHandle(name){return directoryHandle(await lookup('getDirectory', name));},
        async *entries(){
            const reader = entry.createReader();
            while(true){
                const batch = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
                if(!batch.length) return;
                for(const child of batch) yield [child.name, child.isDirectory ? directoryHandle(child) : fileHandle(child)];
            }
        }
    };
}

/**
 * @param {FileSystemDirectoryHandle} handle 선택한 폴더
 * @returns {FileSystemDirectoryHandle} 메타데이터 없는 PBF 타일의 일괄 수집을 막는 읽기용 폴더
 */
export function guardPbfFolderRead(handle){
    function guard(directory, parentName){
        return {
            kind: 'directory',
            name: directory.name,
            // 설정을 완료한 뒤에는 SDK가 이름으로 요청하는 원본 타일을 읽을 수 있습니다.
            getFileHandle: name => directory.getFileHandle(name),
            getDirectoryHandle: name => directory.getDirectoryHandle(name),
            async *entries(){
                for await(const [name, child] of directory.entries()){
                    if(child.kind === 'directory') yield [name, guard(child, directory.name)];
                    else if(/^\d+$/.test(parentName) && /^\d+$/.test(directory.name) && /^\d+\.(pbf|mvt)$/i.test(name)){
                        yield [name, {
                            kind: 'file', name,
                            async getFile(){
                                throw new Error(handle.name + ': PBF 원본 레벨 폴더와 같은 위치에 metadata.json을 두고 다시 열어주세요.');
                            }
                        }];
                    }else yield [name, child];
                }
            }
        };
    }
    return guard(handle, '');
}

/**
 * @param {DataTransfer} transfer 드롭 이벤트에서 접근 가능한 파일과 폴더
 * @returns {object} 공통 수집기에서 메타데이터와 폴더를 지연 조회하는 드롭 항목
 */
export function adaptLegacyFolderDrop(transfer){
    const items = Array.from(transfer.items || [], item => {
        if(item.kind !== 'file') return item;
        const entry = item.webkitGetAsEntry?.();
        return {
            kind: item.kind,
            webkitGetAsEntry: () => entry,
            getAsFile: () => item.getAsFile(),
            async getAsFileSystemHandle(){
                // 네이티브 권한 거부는 그대로 전달하고 핸들이 없는 폴더만 구형 API로 엽니다.
                const native = await item.getAsFileSystemHandle?.();
                if(native?.kind === 'directory') return guardPbfFolderRead(native);
                if(native == null && entry?.isDirectory) return guardPbfFolderRead(directoryHandle(entry));
                return native;
            }
        };
    });
    return {items, files: transfer.files};
}

/**
 * @param {object} item 분석한 PBF 데이터셋
 * @param {object} app 표시 레벨을 적용할 지도
 * @returns {object} 원본 범위와 경량 미리보기의 기본 표시 범위
 */
function pbfPreviewSettings(item, app){
    const params = app.getParam?.();
    const options = item.options || {};
    const min = Math.max(options.minLevel ?? 0, params?.minlevel ?? 0);
    const max = params?.maxlevel ?? 19;
    const sourceMin = Number(item.data?.levels?.[0] ?? item.data?.minzoom);
    const sourceMax = options.realMaxLevel;
    const lightMin = quickFiles.Display.settings('VectorPBF', options, 'light').minLevel;
    return {min, max, sourceMin: Number.isInteger(sourceMin) ? sourceMin : undefined, sourceMax,
        minLevel: Math.min(max, Math.max(min, lightMin)), maxLevel: max};
}

/**
 * @param {object} item 분석한 PBF 데이터셋
 * @param {object} input 뷰어의 생성 설정
 * @param {object} app 표시 레벨을 적용할 지도
 * @returns {{minLevel:number,maxLevel:number}} 검증한 최소·최대 표시 레벨
 */
function pbfDisplayRange(item, input, app){
    const {min, max} = item.pbfSetup || pbfPreviewSettings(item, app);
    const parse = value => value === '' || value == null ? NaN : Number(value);
    const minLevel = parse(input.minLevel), maxLevel = parse(input.maxLevel);
    if(!Number.isInteger(minLevel) || !Number.isInteger(maxLevel) || minLevel < min || maxLevel > max || minLevel > maxLevel){
        const range = min <= max ? `${min}~${max}` : '';
        throw new Error(range ? `최소 표시 레벨과 최대 표시 레벨은 ${range} 사이의 정수로 입력하고, 최소값을 최대값 이하로 지정해주세요.`
            : '현재 지도의 최대 레벨에서 이 PBF의 최소 표시 레벨에 도달할 수 없습니다.');
    }
    return {minLevel, maxLevel};
}

/**
 * @param {object} item 분석한 데이터셋
 * @param {object} input 뷰어의 생성 설정
 * @param {object} context 지도와 파일·폴더 목록
 * @returns {object} 설정을 검증한 미리보기 생성 정의
 */
export function buildPreviewDefinition(item, input, context){
    if(item.kind !== 'pbf' || input.maxLevel === undefined) return quickFiles.Definition.build(item, input, context);
    const {minLevel, maxLevel} = pbfDisplayRange(item, input, context.app);
    const options = {...item.options, minLevel, maxLevel, realMaxLevel: item.options?.realMaxLevel ?? 19};
    const definition = quickFiles.Definition.build({...item, options}, {...input, lightMinLevel: minLevel}, context);
    definition.options.visible = false;
    definition.quickDisplay.maxLevel = maxLevel;
    return definition;
}

/** @param {object} layer 준비한 뷰어 소유 PBF 레이어 @param {object} definition 검증한 미리보기 정의 */
export function limitPbfPreview(layer, definition){
    const maxLevel = definition.quickDisplay?.maxLevel;
    if(!Number.isInteger(maxLevel) || typeof layer?.intersects !== 'function') return;
    const intersects = layer.intersects;
    // 표시 상한을 스케줄러와 PBF 레이어의 직접 타일 요청에 함께 적용합니다.
    layer._useMaxLevel = true;
    layer.intersects = function(rectangle, level){
        return !(level > maxLevel) && intersects.call(this, rectangle, level);
    };
}

/**
 * 공통 가져오기 로직과 독립 Viewer의 선택·표시 상태를 연결합니다.
 * @param {GeOnDTExampleContext} context 공식 예제 런타임
 * @returns {object} 화면에서 사용할 상태와 동작
 */
export function initialize(context){
    const {app, modules} = context;
    // 후처리를 끄고 시작해도 나중에 AO가 켜지지 않도록 렌더러에 적용합니다.
    app.setPostOption?.({useAO: false});
    const files = quickFiles;
    const standalone = context.runtime?.standalone === true;
    const records = new Map(), drafts = new Map(), attempts = new Map(), listeners = new Set(), retiring = new Map();
    const pbfTileCache = createPbfTileCacheBudget();
    let selectedFiles = [], directories = [], items = [], standaloneDiagnostics = [], selectedKey = '', selectedRecordId = '';
    const automaticKeys = new Set();
    let modelSelectionRequired = false, outputSetup;
    let pickedObject;
    const boundsScene = app.getScene?.();
    let busy = false, disposed = false, message = '파일을 놓거나 샘플을 열어 미리보기를 시작하세요.', error = '', progress;
    let messageTransient = false, messageRevision = 0;
    let tileUpdatesPaused = false, externalStop = app.isStopUpdate?.() || false;
    const stopDescriptor = Object.getOwnPropertyDescriptor(app, 'setStopUpdate'), originalStop = app.setStopUpdate;
    const streamedObjectTypes = new Set(['U3F', 'Tiles', 'BIMTiles', 'I3F', 'VCTR']);
    const tileTypes = new Set(['TMS', 'Height', 'PBF', 'VectorPBF', 'U3F', 'Tiles', 'BIMTiles', 'I3F', 'VCTR',
        'QuickImage', 'ShapeImage', 'GeoJSONImage', 'DXFImage', 'QuickWKT', 'QuickTopoJSON']);
    const modelTypes = new Set(['Static', 'TDS', 'QuickImagePlane']);
    /** @param {object} record 미리보기 @returns {boolean} 로컬 PBF 타일을 소유하는지 여부 */
    const isLocalPbf = record => record.definition.quickSource?.kind === 'pbf';
    /** @param {object} first 분석 항목 @param {object} second 분석 항목 @returns {boolean} 같은 원본 파일인지 여부 */
    const sameSource = (first, second) => first.key === second.key && first.files?.entry === second.files?.entry;
    /** @param {object | undefined} record 미리보기 @returns {boolean} 원본 파일로 생성 설정을 다시 열 수 있는지 여부 */
    const canConfigureRecord = record => Boolean(record?.item.outputChoice && record.definition.quickSource);
    /** @returns {boolean} 타일 갱신 제어를 사용할 데이터가 있는지 여부 */
    const hasTileRecords = () => Array.from(records.values()).some(record => tileTypes.has(record.definition.type));
    /** @returns {boolean} 처음 고도 표면 준비를 마쳐 갱신 제어를 사용할 수 있는지 여부 */
    const canPauseTiles = () => {
        let hasTile = false;
        for(const {definition, surface} of records.values()){
            if(definition.type === 'Height' && !surface) return false;
            hasTile ||= tileTypes.has(definition.type);
        }
        return hasTile;
    };
    /** @returns {void} 중지 중의 이동을 누적하지 않고 현재 카메라에서 다시 선택합니다. */
    function resumeTileUpdates(){
        if(disposed || tileUpdatesPaused) return;
        app.changeUpdate?.();
        if(app.isStopUpdate?.()) return;
        for(const record of records.values()){
            if(!record.visible) continue;
            record.heightSchedule?.();
        }
    }
    /** @param {boolean} value SDK 내부 작업의 중지 상태 @returns {void} 사용자 중지와 내부 작업의 중지를 각각 유지합니다. */
    function stopUpdate(value){
        externalStop = value;
        originalStop.call(this, tileUpdatesPaused || externalStop);
        if(!externalStop) resumeTileUpdates();
        notify();
    }
    if(typeof originalStop === 'function') app.setStopUpdate = stopUpdate;
    /**
     * 타일 자동 갱신을 제어하며 이미 표시한 객체와 렌더링은 유지합니다.
     * @param {boolean} paused 사용자 일시정지 여부
     * @param {boolean} [refresh=true] 재개 시 현재 영역을 다시 선택할지 여부
     * @returns {void}
     */
    function setTileUpdatesPaused(paused, refresh = true){
        if(disposed || tileUpdatesPaused === !!paused || (paused && !canPauseTiles())) return;
        tileUpdatesPaused = !!paused;
        originalStop?.call(app, tileUpdatesPaused || externalStop);
        if(tileUpdatesPaused) for(const record of records.values()){record.heightPause?.(); record.surface?.cancel?.();}
        else if(refresh) resumeTileUpdates();
        notify();
    }
    let operation, pending, automatic, settingsVersion = 0, fitVersion = 0;
    const cameraControl = configureMapControl(app, () => {
        if(busy || canPauseTiles()) return true;
        for(const record of records.values()) if(record.visible && record.surface?.getState?.().loading) return true;
        return false;
    }, () => {fitVersion++;});
    let shadingMode = 'realistic';

    /** 현재 선택 항목을 찾습니다. @returns {object | undefined} 분석 항목 */
    function selectedItem(){return items.find(item => item.key === selectedKey);}
    /**
     * 같은 문구의 새 안내와 백그라운드 상태 알림을 구분합니다.
     * @param {string} text 표시 문구
     * @param {boolean} [transient=false] 완료·취소 후 잠시 표시할 안내인지 여부
     * @returns {void}
     */
    function setMessage(text, transient = false){message = text; messageTransient = transient; messageRevision++;}
    /** @param {object} [item] 입력을 구성할 항목 @returns {object} 선택 항목의 생성 설정 */
    function currentOptions(item = selectedItem()){
        const preferredType = item?.kind === 'pbf' && item.candidates?.some(candidate => candidate.type === 'VectorPBF')
            ? 'VectorPBF' : item?.selectedType;
        const draft = drafts.get(item?.key);
        const levels = item?.pbfSetup && {minLevel: item.pbfSetup.minLevel, maxLevel: item.pbfSetup.maxLevel};
        return {type: preferredType || item?.candidates?.[0]?.type, sourceCRS: item?.sourceCRS || item?.options?.sourceCRS || '',
            ...levels, ...draft, placement: 'center', scale: 1,
            displayMode: levels ? draft?.displayMode ?? 'light' : 'original', drawLine: false, useEdge: false};
    }
    /** @param {object} record 검사할 레이어 @returns {boolean} 화면 선택 대상으로 준비되어 있는지 여부 */
    function canPickFrom(record){
        return record.visible && record.status === 'ready' && !record.surface && typeof record.inspector?.pickObject === 'function';
    }
    /**
     * 실행 객체를 외부에 노출하지 않고 화면에 필요한 상태를 제공합니다.
     * @param {boolean} [syncBounds=false] 화면 알림과 함께 경계 상자를 갱신할지 여부
     * @returns {object} 선택·가이드·생성 결과
     */
    function getState(syncBounds = false){
        const selected = records.get(selectedRecordId), item = selected?.item || selectedItem();
        const input = selected?.input || currentOptions();
        const pendingOutput = outputSetup?.item;
        const height = selected?.surface?.getState?.() || selected?.surface?.info;
        const heightLoading = !busy && selected?.visible !== false && height?.loading === true;
        const inspection = selected?.inspector ? {...selected.inspector.getState(), heightPreview: height,
            position: getInspectionPosition(selected, height)} : undefined;
        const emptyBounds = boundsStatus(false, false);
        const inspectedMeshes = boundsScene && selected?.visible && selected.status === 'ready' ? inspection?.meshes : undefined;
        const meshes = Object.fromEntries((inspectedMeshes || []).map(mesh =>
            [mesh.id, boundsStatus(validMeshBounds(mesh.bounds), selected.meshBounds?.has(mesh.id))]));
        const bounds = {mesh: meshes[inspection?.selectedMeshId] || emptyBounds, dataset: emptyBounds, meshes};
        const recordSnapshots = Array.from(records.values(), record => {
            const datasetExtent = boundsScene && record.status === 'ready' && (
                record === selected || record.datasetBoundsEnabled || isLocalPbf(record) ? getDatasetGridBounds(record.id) : record.gridBounds);
            const datasetBounds = boundsStatus(Boolean(datasetExtent), record.datasetBoundsEnabled);
            if(record === selected) bounds.dataset = datasetBounds;
            if(syncBounds) updateBoundsHelpers(record, datasetExtent, record === selected ? inspection : undefined);
            return {id: record.id, label: record.label, type: record.definition.type, sampleId: record.sampleId, itemKey: record.item.key,
                visible: record.visible, status: record.status, error: record.error, canConfigure: canConfigureRecord(record), datasetBounds};
        });
        const object = inspection?.selectedObject;
        const visiblePick = selected?.visible && pickedObject?.recordId === selected.id
            && object?.effectiveVisible && object.id === pickedObject.id ? object : undefined;
        const tileUpdatesAvailable = canPauseTiles();
        return {busy, heightLoading, tileUpdatesAvailable, tileUpdatesPaused,
            tileUpdatesBlocked: !tileUpdatesPaused && app.isStopUpdate?.() === true,
            message: tileUpdatesPaused ? '타일 갱신을 일시정지했습니다. 현재 타일을 유지하며 진행 중인 작업은 마무리합니다.' : message,
            messageTransient: !tileUpdatesPaused && messageTransient, messageRevision,
            error: error || height?.error || '', progress,
            heightPreview: selected?.visible !== false ? height : undefined,
            heightMessage: heightLoading ? `상세 고도 타일 ${height.total ? `${height.completed}/${height.total}` : '표시 중'}` : '',
            heightProgress: heightLoading && height.completed < height.total ? {phase: 'height', completed: height.completed, total: height.total} : undefined,
            shadingMode, autoRotate: !tileUpdatesAvailable && cameraControl?.getAutoRotate() === true, cameraPreset: cameraControl?.getPreset(),
            wheelZoomSpeed: cameraControl?.getZoomSpeed(),
            items: items.map(item => ({...item, diagnostics: itemDiagnostics(item)})), selectedKey, selectedRecordId,
            modelSelectionRequired, modelChoices: modelSelectionRequired ? items.filter(item => item.kind === 'model').map(item => ({...item})) : [],
            standaloneDiagnostics, options: currentOptions(),
            supportsAnimation: selected?.definition.type === 'Static' && (/\.(?:glb|gltf|fbx|dae)$/i.test(item?.path || '') || Boolean(item?.data?.asset)),
            outputDialog: pendingOutput ? {item: {...pendingOutput}, options: outputSetup.record?.input || currentOptions(pendingOutput),
                sequence: outputSetup.items && {current: outputSetup.index + 1, total: outputSetup.items.length},
                error: outputSetup.items && pendingOutput.creationError} : undefined,
            pbfTileCache: pbfTileCache.getState(),
            code: createPreviewCode(item, input),
            inspection, bounds, pickedObject: visiblePick,
            // 타일 모델은 카메라 이동 뒤 화면에 새 객체가 나타날 수 있습니다.
            objectPickingAvailable: !busy && Array.from(records.values()).some(record => canPickFrom(record)
                && (streamedObjectTypes.has(record.definition.type) || record.inspector.hasPickableObject?.() === true)),
            records: recordSnapshots};
    }
    /** @param {boolean} available 유효한 월드 경계가 있는지 여부 @param {boolean} [enabled] 사용자가 경계 상자를 켰는지 여부 */
    function boundsStatus(available, enabled){return {available, visible: available && enabled === true};}

    /** @param {object | undefined} extent 메시 월드 경계 @returns {boolean} 경계선에 사용할 수 있는지 여부 */
    function validMeshBounds(extent){
        const issue = files.Placement.getBoundsIssue(extent);
        return issue !== 'invalid' && issue !== 'height';
    }

    /**
     * 데이터 또는 개별 메시가 소유한 월드 경계선을 갱신합니다.
     * @param {import('three').Box3Helper | undefined} helper 기존 경계선
     * @param {object | false | undefined} extent 표시 범위
     * @param {'mesh'|'dataset'} kind 경계 종류
     * @returns {import('three').Box3Helper | undefined} 표시 중인 경계선
     */
    function updateBoundsHelper(helper, extent, kind){
        if(!extent){
            helper?.removeFromParent();
            helper?.dispose();
            return;
        }
        if(!helper){
            const {Box3, Box3Helper} = GeOnDT.THREE;
            // 원본 모델과 분리해 경계선을 다시 경계 계산이나 객체 선택에 포함하지 않습니다.
            helper = new Box3Helper(new Box3(), kind === 'mesh' ? 0xd66a16 : 0x07758c);
            helper.name = 'u3d-viewer-bounds-' + kind;
            helper.renderOrder = kind === 'mesh' ? 10011 : 10010;
            helper.raycast = () => {};
            helper.userData.quickFileInspectorMarker = true;
            Object.assign(helper.material, {depthWrite: false, fog: false, transparent: true});
            boundsScene.add(helper);
        }
        helper.box.copy(extent);
        return helper;
    }

    /** @param {object} record 미리보기 @param {object | false | undefined} datasetExtent 데이터 전체 경계 @param {object} [inspection] 선택한 데이터의 검사 스냅샷 */
    function updateBoundsHelpers(record, datasetExtent, inspection){
        const shown = record.visible && record.status === 'ready';
        record.datasetBoundsHelper = updateBoundsHelper(record.datasetBoundsHelper, shown && record.datasetBoundsEnabled && datasetExtent, 'dataset');
        if(!record.meshBounds?.size) return;
        const extents = new Map();
        if(shown){
            for(const mesh of (inspection || record.inspector?.getState())?.meshes || []){
                if(record.meshBounds.has(mesh.id) && validMeshBounds(mesh.bounds)) extents.set(mesh.id, mesh.bounds);
            }
        }
        for(const [id, helper] of record.meshBounds) record.meshBounds.set(id, updateBoundsHelper(helper, extents.get(id), 'mesh'));
    }
    /** @param {boolean} [updateMap=true] 지도 갱신도 요청할지 여부 @returns {void} 같은 검사 스냅샷을 구독자에게 전달합니다. */
    function notify(updateMap = true){
        if(disposed) return;
        if(listeners.size || Array.from(records.values()).some(record => record.datasetBoundsEnabled || record.meshBounds?.size)){
            const state = getState(true);
            for(const listener of listeners) listener(state);
        }
        if(updateMap) app.setUpdateDate();
    }

    function fileNotice(messages){
        return standalone && messages.length ? '파일 분석 결과에서 파일별 원인과 조치를 확인하세요.' : messages.join('\n');
    }
    /**
     * 목록에서 먼저 제거한 생성 중 객체도 비동기 자원 정리가 끝날 때까지 추적합니다.
     * @param {object} record 해제할 미리보기
     * @returns {Promise<void>} 소유 자원 정리 완료
     */
    function retire(record){
        if(record.cleanup) return record.cleanup;
        let cleanup;
        try {
            record.datasetBoundsHelper = updateBoundsHelper(record.datasetBoundsHelper, undefined, 'dataset');
            for(const helper of record.meshBounds?.values() || []) updateBoundsHelper(helper, undefined, 'mesh');
            record.meshBounds?.clear();
            record.heightCleanup?.();
            record.inspectionCleanup?.();
            try {record.inspector?.dispose();} finally {
                try {record.surface?.dispose();} finally {
                    try {record.wrapper.dispose();} finally {record.releasePbfCache?.();}
                }
            }
            cleanup = Promise.resolve(record.wrapper._cleanupPromise);
        }
        catch(reason){cleanup = Promise.reject(reason);}
        record.cleanup = cleanup; retiring.set(cleanup, isLocalPbf(record));
        const done = () => retiring.delete(cleanup);
        cleanup.then(done, done);
        return cleanup;
    }
    /**
     * 현재 작업을 취소하고 늦은 응답의 소유권을 해제합니다.
     * @param {boolean} [announce=true] 취소 안내 여부
     */
    function cancel(announce = true){
        fitVersion++;
        cameraControl?.stopPositioning();
        operation?.abort(); operation = undefined;
        for(const record of records.values()) record.surface?.cancel?.();
        if(pending){
            const record = pending; pending = undefined;
            records.delete(record.id);
            if(record.item.manualOutput){
                const history = attempts.get(record.item.key);
                if(history?.get(record.inputKey)?.recordId === record.id){
                    const item = items.find(value => sameSource(value, record.item));
                    if(item) item.creationStatus = 'available';
                    history.delete(record.inputKey);
                }
                if(selectedRecordId === record.id) selectedRecordId = '';
            }
            void retire(record);
        }
        if(!hasTileRecords()) setTileUpdatesPaused(false, false);
        if(announce && (modelSelectionRequired || outputSetup?.items)) outputSetup = undefined;
        modelSelectionRequired = false;
        busy = false; progress = undefined;
        if(announce){setMessage('진행 중인 가져오기를 취소했습니다.', true); error = ''; notify();}
    }
    /**
     * 새 작업을 시작하여 이전 분석·생성 결과를 구분합니다.
     * @param {string} text 진행 안내
     * @returns {AbortController} 현재 작업의 취소 제어기
     */
    function begin(text){
        if(disposed) throw new DOMException('종료한 Viewer입니다.', 'AbortError');
        cancel(false); setTileUpdatesPaused(false, false);
        operation = new AbortController(); busy = true; setMessage(text); error = ''; notify();
        return operation;
    }
    /**
     * 작업 실패를 현재 화면에만 반영합니다.
     * @param {unknown} reason 실패 원인
     * @param {AbortController} controller 시작 당시 작업
     */
    function failed(reason, controller){
        if(disposed || operation !== controller || controller.signal.aborted) return;
        if(reason && typeof reason === 'object' && 'name' in reason && reason.name === 'AbortError'){
            error = ''; setMessage('파일 가져오기가 취소되었습니다.', true); return;
        }
        error = reason instanceof Error ? reason.message : String(reason);
        setMessage('입력 파일과 가이드를 확인해주세요.');
    }
    /**
     * 파일 또는 상대 경로 목록을 같은 공통 분석기에 전달합니다.
     * @param {Iterable<File | {path:string,file:File}>} input 선택 파일
     * @param {Array<object>} [handles] 지연 조회할 폴더
     * @param {boolean} [fromFolder=false] 폴더 입력의 타일을 수동 설정할지 여부
     * @param {boolean} [chooseOutput=false] 여러 생성 방식이 있으면 선택을 먼저 받을지 여부
     * @returns {Promise<boolean>} 현재 회차의 분석·자동 표시를 완료했는지 여부
     */
    async function openFiles(input, handles = input?.directories || [], fromFolder = false, chooseOutput = false){
        outputSetup = undefined;
        const controller = begin('파일과 참조 자원을 확인하는 중입니다.');
        try {
            const list = Array.from(input, entry => entry.file ? entry : {path: entry.webkitRelativePath || entry.name, file: entry});
            // @example-code:start viewer.import
            const result = await files.Analysis.analyze(list, {
                signal: controller.signal, directories: handles, allowMissingTextures: true,
                onProgress(value){if(operation === controller && !controller.signal.aborted){progress = value; notify();}}
            });
            // @example-code:end viewer.import
            if(disposed || operation !== controller || controller.signal.aborted) return false;
            selectedFiles = list; directories = handles; items = result.items; drafts.clear(); attempts.clear();
            standaloneDiagnostics = analysisOnlyFiles(result);
            for (const item of items){
                if (!item.error && item.kind === 'geojson' && item.data?.type === 'FeatureCollection' && !Array.isArray(item.data.features))
                    item.error = 'GeoJSON FeatureCollection의 features 필드에 배열이 필요합니다.';
                if (!item.error && item.kind === 'model' && item.data?.asset && typeof item.data.asset.version !== 'string')
                    item.error = 'glTF의 asset.version 필드에 버전 문자열이 필요합니다.';
            }
            const folderPaths = handles.map(({path}) => path.replace(/\\/g, '/').replace(/\/+$/, '') + '/');
            const models = items.filter(item => item.kind === 'model');
            const modelFolders = new Set(models.filter(model => !model.error)
                .map(({path}) => path.substring(0, path.lastIndexOf('/'))).filter(Boolean));
            for(const item of items){
                if(item.kind === 'pbf' && !item.error && (fromFolder || item.files?.entry?.webkitRelativePath
                    || folderPaths.some(path => item.path.startsWith(path)))) item.pbfSetup = pbfPreviewSettings(item, app);
                item.outputChoice = !item.error && item.candidates.length > 1;
                // 폴더째 연 모델에 딸린 이미지는 파일 목록에서 따로 요청할 때만 설정합니다.
                const imageFolders = fromFolder && item.kind === 'image' && item.path.split('/').slice(0, -1);
                const bundledImage = imageFolders && imageFolders.some((_, index) =>
                    modelFolders.has(imageFolders.slice(0, index + 1).join('/')));
                item.manualOutput = Boolean(item.pbfSetup || (chooseOutput && item.outputChoice && !bundledImage));
            }
            modelSelectionRequired = models.length > 1;
            const configurable = items.filter(item => item.outputChoice && item.manualOutput);
            const outputItems = modelSelectionRequired && configurable.length === 1 && configurable[0].kind === 'image' ? [] : configurable;
            const output = outputItems.find(item => item.pbfSetup) || outputItems.find(item => item.kind !== 'image') || outputItems[0];
            const outputMessage = output?.pbfSetup ? 'PBF 메타데이터와 표시 레벨을 확인한 뒤 미리보기를 만들어주세요.'
                : '생성 방식을 선택한 뒤 미리보기를 만들어주세요.';
            selectedKey = (output || items.find(item => !item.error) || items[0])?.key || '';
            selectedRecordId = '';
            automaticKeys.clear();
            for(const item of items){
                if(!item.manualOutput && item.kind !== 'image' && (item.kind !== 'model' || models.length === 1)) automaticKeys.add(item.key);
            }
            const warnings = result.warnings.filter(Boolean);
            const deferredImport = !modelSelectionRequired && automaticKeys.size ? {warnings} : undefined;
            outputSetup = output && {item: output, deferredImport, index: 0,
                items: outputItems.length > 1 ? [output, ...outputItems.filter(item => item !== output)] : undefined};
            if(modelSelectionRequired || output || !automaticKeys.size){
                setMessage(modelSelectionRequired ? '불러올 모델을 선택해주세요. 이미지는 필요할 때 따로 열 수 있습니다.'
                    : output ? outputMessage
                    : items.some(item => item.kind === 'image') ? '이미지를 선택하고 이미지 열기를 눌러주세요.' : '독립적으로 열 수 있는 데이터셋을 찾지 못했습니다.');
                error = fileNotice(warnings);
                return true;
            }
            await hidePreviews(controller);
            if(disposed || operation !== controller || controller.signal.aborted) return false;
            setMessage(items.length ? `생성 후보 ${items.length}개를 표시하는 중입니다.` : '독립적으로 열 수 있는 데이터셋을 찾지 못했습니다.');
            error = fileNotice(warnings);
            await runAutomatic(controller, warnings);
            if(disposed || operation !== controller || controller.signal.aborted) return false;
            return true;
        }catch(reason){failed(reason, controller); return false;}
        finally {if(operation === controller){busy = false; progress = undefined; operation = undefined; notify();}}
    }
    /**
     * 권한을 받은 폴더에서 진입 파일과 필요한 원본 파일만 수집합니다.
     * @returns {Promise<void>} 폴더 분석과 생성 가능한 파일의 자동 표시 완료
     */
    async function openDirectory(){
        if(typeof window.showDirectoryPicker !== 'function') throw new Error('이 브라우저에서는 파일 탐색기에서 폴더를 3D 화면에 놓아주세요.');
        let handle;
        try {handle = await window.showDirectoryPicker({mode: 'read'});}
        catch(reason){if(reason?.name === 'AbortError') return; throw reason;}
        const controller = begin('폴더의 진입 파일을 확인하는 중입니다.');
        try {
            const selected = await files.Directory.read(guardPbfFolderRead(handle), {signal: controller.signal});
            if(operation === controller && !controller.signal.aborted) await openFiles(selected, selected.directories, true, true);
        }catch(reason){failed(reason, controller);}
        finally {if(operation === controller){busy = false; operation = undefined; notify();}}
    }
    /**
     * 드롭 이벤트가 유효할 때 항목 핸들을 먼저 확보하고 상대 경로를 보존합니다.
     * @param {DataTransfer} transfer 드롭한 파일·폴더
     * @returns {Promise<void>} 수집·분석과 생성 가능한 파일의 자동 표시 완료
     */
    async function openDrop(transfer){
        const controller = begin('놓은 파일과 폴더를 확인하는 중입니다.');
        try {
            const selected = await files.Directory.readDrop(adaptLegacyFolderDrop(transfer), {signal: controller.signal});
            if(operation === controller && !controller.signal.aborted) await openFiles(selected, selected.directories, true, true);
        }catch(reason){failed(reason, controller);}
        finally {if(operation === controller){busy = false; operation = undefined; notify();}}
    }
    /** @param {object} item 명시적으로 미리보기를 다시 요청한 파일 */
    function retryInput(item){
        const history = attempts.get(item.key), key = inputKey(item, currentOptions(item));
        const attempt = history?.get(key);
        if(attempt?.error || attempt?.removed) history.delete(key);
    }

    /**
     * 선택 파일을 명시적으로 요청하면 실패하거나 삭제한 입력도 다시 생성합니다.
     * @returns {Promise<void>} 생성·표시·범위 이동 완료
     */
    async function createSelected(){
        const item = selectedItem();
        if(!item) throw new Error('생성할 파일을 먼저 선택해주세요.');
        if(item.error) throw new Error(item.error);
        if(automatic && automatic.controller === operation) return automatic.promise;
        if(item.sampleId === 'height') return loadSample(item.sampleId);
        const replacing = modelSelectionRequired;
        if(item.kind === 'model') for(const model of items.filter(value => value.kind === 'model')) automaticKeys.delete(model.key);
        if(!item.manualOutput) automaticKeys.add(item.key);
        const deferredImport = outputSetup?.item === item ? outputSetup.deferredImport : undefined;
        if(outputSetup?.item === item) outputSetup = undefined;
        modelSelectionRequired = false;
        retryInput(item);
        await createPreviews(replacing, item.manualOutput ? item : undefined, deferredImport);
    }
    /**
     * 선택한 모델로 바꾸기 직전에 이전 미리보기를 숨깁니다.
     * 선택을 취소한 경우에는 이전 화면을 유지합니다.
     * @param {AbortController} controller 현재 생성 회차
     * @returns {Promise<void>} 이전 표시 정리 완료
     */
    async function hidePreviews(controller){
        for(const record of records.values()){
            if(record.visible && record.status !== 'loading') await show(record.id, false);
            if(disposed || operation !== controller || controller.signal.aborted) return;
        }
        cameraControl?.clearFocus();
    }
    /**
     * @param {boolean} [replacing=false] 이전 화면 대신 새로 표시할지 여부
     * @param {object} [manualItem] 명시적으로 설정을 적용한 데이터
     * @param {{warnings:Array<string>}} [deferredImport] 설정을 기다린 파일 열기 회차
     * @returns {Promise<void>} 허용한 입력의 표시 완료
     */
    async function createPreviews(replacing = false, manualItem, deferredImport){
        const controller = begin('미리보기를 생성하는 중입니다.');
        try {
            if(replacing || deferredImport) await hidePreviews(controller);
            if(disposed || operation !== controller || controller.signal.aborted) return;
            await runAutomatic(controller, deferredImport?.warnings || [], manualItem, Boolean(deferredImport));
        }
        catch(reason){failed(reason, controller);}
        finally {if(operation === controller){busy = false; progress = undefined; operation = undefined; notify();}}
    }
    /**
     * @param {object} setup 파일별 설정 진행 상태
     * @param {object} input 현재 파일에서 검증한 설정
     * @returns {Promise<void>} 현재 파일을 생성하고 다음 입력을 기다립니다.
     */
    async function createSequentialPreview(setup, input){
        const {item} = setup;
        drafts.set(item.key, input);
        retryInput(item);
        selectedKey = item.key; selectedRecordId = '';
        const controller = begin('미리보기를 생성하는 중입니다.');
        const current = () => !disposed && operation === controller && !controller.signal.aborted;
        try {
            await runAutomatic(controller, [], item);
            if(!current() || outputSetup !== setup) return;
            if(item.creationStatus !== 'ready') return;
            const index = setup.index + 1, next = setup.items[index];
            if(next){
                outputSetup = {...setup, item: next, index};
                selectedKey = next.key;
                setMessage(`${next.label || next.path}의 생성 방식을 선택해주세요.`);
                return;
            }
            outputSetup = undefined;
            if(setup.deferredImport) await runAutomatic(controller, setup.deferredImport.warnings);
        }catch(reason){
            if(current() && outputSetup === setup){
                item.creationError = reason instanceof Error ? reason.message : String(reason);
            }
            failed(reason, controller);
        }
        finally {if(operation === controller){busy = false; progress = undefined; operation = undefined; notify();}}
    }

    /**
     * 동등한 입력은 같은 회차에서 한 번만 생성하고 실패한 모델도 자동 반복하지 않습니다.
     * @param {object} item 분석 항목
     * @param {object} input 생성 입력
     * @returns {string} 의미 있는 입력값을 정규화한 키
     */
    function inputKey(item, input){
        const {type, sourceCRS, height, fieldHeight, fieldFloor, label} = files.Definition.inputRules(item, input);
        const values = [type, sourceCRS, height, fieldHeight, fieldFloor, label];
        if(item.pbfSetup) values.push(input.displayMode, Number(input.minLevel), Number(input.maxLevel));
        return JSON.stringify(values);
    }
    /**
     * 같은 분석 회차의 생성은 순차 처리하며, 생성 중 바뀐 필수 입력도 다음 순회에 반영합니다.
     * @param {AbortController} controller 분석 또는 설정 변경 회차
     * @param {Array<string>} [warnings=[]] 분석 경고
     * @param {object} [manualItem] 확인을 마친 데이터
     * @param {boolean} [includeAutomatic=false] 설정 전에 보류한 자동 생성 항목도 표시할지 여부
     * @returns {Promise<void>} 생성 가능한 모든 항목의 표시 완료
     */
    function runAutomatic(controller, warnings = [], manualItem, includeAutomatic = false){
        if(automatic?.controller === controller) return automatic.promise;
        const task = {controller};
        automatic = task;
        task.promise = Promise.resolve().then(async () => {
            const current = () => !disposed && operation === controller && !controller.signal.aborted;
            const targets = () => {
                const ordinary = !manualItem || includeAutomatic ? items.filter(item => automaticKeys.has(item.key)) : [];
                return manualItem ? [...ordinary, manualItem] : ordinary;
            };
            let revision;
            do {
                revision = settingsVersion;
                for(const item of targets()){
                    if(!current()) return;
                    if(item.error) continue;
                    const input = currentOptions(item), key = inputKey(item, input);
                    const previous = attempts.get(item.key)?.get(key);
                    const existing = records.get(previous?.recordId);
                    if(existing || previous?.error || previous?.removed){
                        item.creationError = previous.error;
                        item.creationStatus = item.creationError ? 'error' : existing?.status || 'removed';
                        if(existing && item.key === selectedKey) selectedRecordId = existing.id;
                        continue;
                    }
                    let definition;
                    try {definition = buildPreviewDefinition(item, input, {app, files: selectedFiles, directories});}
                    catch(reason){
                        item.creationError = reason instanceof Error ? reason.message : String(reason);
                        item.creationStatus = 'waiting';
                        continue;
                    }
                    if(item.pbfSetup){
                        const previousPbf = Array.from(records.values()).filter(record => isLocalPbf(record) && sameSource(record.item, item));
                        const cleaningPbf = Array.from(retiring.keys()).filter(cleanup => retiring.get(cleanup));
                        if(previousPbf.length || cleaningPbf.length){
                            setMessage('기존 PBF의 타일 요청과 캐시를 정리하는 중입니다.'); notify();
                            if(!current()) return;
                            await Promise.all([...cleaningPbf, ...previousPbf.map(record => remove(record.id, false))]);
                            if(!current()) return;
                        }
                    }
                    if(!attempts.has(item.key)) attempts.set(item.key, new Map());
                    attempts.get(item.key).set(key, {error: ''});
                    item.creationError = ''; item.creationStatus = 'loading';
                    selectedKey = item.key; selectedRecordId = '';
                    await createItem(item, input, definition, key, controller);
                }
            }while(!manualItem && current() && revision !== settingsVersion);
            if(!current()) return;
            const problems = targets().filter(item => item.creationError || item.error);
            const waiting = problems.find(item => item.creationStatus === 'waiting');
            if(waiting){selectedKey = waiting.key; selectedRecordId = '';}
            error = fileNotice([...warnings, ...problems.map(item => {
                const message = item.creationError || item.error;
                const diagnostic = fileDiagnostic(message, item.path, !item.creationError);
                const detail = diagnostic && ['unsupported-version', 'unsupported-extension'].includes(diagnostic.kind)
                    ? `${diagnostic.label} · ${diagnostic.reason}\n${diagnostic.action}`
                    : message;
                return `${item.label || item.path}: ${detail}`;
            })]);
            if(waiting) setMessage(manualItem ? '불러오기 설정을 확인한 뒤 다시 만들어주세요.' : '필수 입력을 채우면 해당 파일을 자동으로 표시합니다.');
            else if(problems.length) setMessage('일부 파일을 열지 못했습니다. 항목별 오류를 확인해주세요.');
            notify();
        }).finally(() => {if(automatic === task) automatic = undefined;});
        return task.promise;
    }
    /**
     * 검증한 파일 정의로 미리보기를 소유하고 실제 표시와 중심 이동을 기다립니다.
     * @param {object} item 원본 분석 항목
     * @param {object} input 생성 입력
     * @param {object} definition 검증한 생성 정의
     * @param {string} key 정규화한 입력 키
     * @param {AbortController} controller 현재 생성 회차
     * @param {object | null} [attempt] 현재 분석에 속한 생성 이력, 이전 분석의 미리보기면 null
     * @returns {Promise<object | undefined>} 표시가 완료된 미리보기
     */
    async function createItem(item, input, definition, key, controller, attempt = attempts.get(item.key)?.get(key)){
        let record;
        try {
            setMessage(`${definition.label} 파일을 읽고 객체를 생성하는 중입니다.`); progress = undefined;
            // @example-code:start viewer.create
            const localPbf = definition.quickSource?.kind === 'pbf';
            if(localPbf) definition.options.visible = false;
            const wrapper = previewFactory.create(GeOnDT, app, definition);
            wrapper.definition = definition;
            record = {id: wrapper.name, label: definition.label, definition, wrapper, item: {...item}, input: {...input}, inputKey: key, visible: true, status: 'loading', error: ''};
            if(attempt) attempt.recordId = record.id;
            pending = record; records.set(record.id, record); selectedRecordId = record.id;
            wrapper.onSourceError = detail => {
                if(!disposed && records.get(record.id) === record){record.error = detail?.error?.message || '자료를 표시하지 못했습니다.'; record.status = 'error'; notify();}
            };
            notify();
            await wrapper.create();
            controller.signal.throwIfAborted();
            if(localPbf){
                if(typeof wrapper.layer?._setViewerPbfTileBudget !== 'function'){
                    throw new Error('현재 SDK에 PBF 타일 캐시 기능이 없습니다. SDK를 새로 불러와주세요.');
                }
                record.releasePbfCache = wrapper.layer._setViewerPbfTileBudget(pbfTileCache);
            }
            limitPbfPreview(wrapper.layer, definition);
            const sourceWarnings = wrapper.definition?.quickSource?.warnings || [];
            if(sourceWarnings.length){
                item.warnings = [...new Set([...(item.warnings || []), ...sourceWarnings])];
                record.item.warnings = item.warnings.slice();
            }
            /** @param {object} layer 생성된 SDK 레이어 @returns {boolean} 래스터 지형에 도형을 합성하는 계열인지 여부 */
            const isTerrainVector = layer => layer instanceof GeOnDT.vector.U2dVectorShaderLayer
                || layer instanceof GeOnDT.image.U3dShaderMeasureLayer;
            if(isTerrainVector(wrapper.layer)){
                let base = app.getInstanceBaseLayer();
                if(!base || isTerrainVector(base)){
                    // 벡터·측정 입력을 실을 래스터만 준비하고 기존 영상 선택은 유지합니다.
                    const canvas = document.createElement('canvas');
                    canvas.width = canvas.height = 256;
                    base = app.createXYZImageLayer({name: 'viewer-vector-base-' + crypto.randomUUID(),
                        baseUrl: canvas.toDataURL('image/png'), visible: true, transparent: true,
                        minLevel: 0, maxLevel: app.getParam().maxlevel, renderOrder: -1});
                    if(!base) throw new Error('도형을 표시할 빈 이미지 배경을 만들지 못했습니다.');
                    app.setNameBaseLayer(base.getName());
                }
                await base.ready;
                controller.signal.throwIfAborted();
                if(disposed || operation !== controller) return;
            }
            if(definition.type === 'Height' && heightPreview){
                await wrapper.show(false);
                const surface = await heightPreview.create(GeOnDT, app, wrapper, controller.signal, state => {
                    if(disposed || operation !== controller || controller.signal.aborted) return;
                    progress = state.completed < state.total ? {phase: 'height', completed: state.completed, total: state.total} : undefined;
                    setMessage(`${record.label} 고도 타일을 준비하는 중입니다.${state.total ? ` (${state.completed}/${state.total})` : ''}`); notify();
                });
                if(controller.signal.aborted || records.get(record.id) !== record){surface.dispose(); controller.signal.throwIfAborted(); return;}
                record.surface = surface;
                controller.signal.throwIfAborted();
            } else await wrapper.show(true);
            // @example-code:end viewer.create
            if(disposed || operation !== controller || !records.has(record.id)) return;
            record.status = 'presenting';
            setMessage(`${record.label} 표시 범위로 이동하고 타일을 준비하는 중입니다.`); progress = undefined; notify();
            // @example-code:start viewer.inspection
            const inspector = modules.inspector?.default;
            if(inspector){
                record.inspector = inspector.create(GeOnDT, app, record.surface?.wrapper || wrapper, definition);
                record.inspector.setShadingMode?.(shadingMode);
                record.inspectionCleanup = record.inspector.subscribe?.(() => {
                    if(!disposed && records.get(record.id) === record && (selectedRecordId === record.id || (record.visible && record.meshBounds?.size))) notify(false);
                });
            }
            // @example-code:end viewer.inspection
            if(record.surface) trackHeight(record);
            const positioning = fit(record.id, controller.signal);
            let [focused, presented] = await Promise.all([positioning, waitForPresentation(record, controller, positioning)]);
            const current = () => !disposed && operation === controller && !controller.signal.aborted && records.get(record.id) === record;
            if(!current()) return;
            const refit = presented === false && item.pbfSetup ? refitPbfRange(definition.options.maxLevel) : undefined;
            if(refit){
                const [moved, shown] = await Promise.all([refit, waitForPresentation(record, controller, refit)]);
                if(!current()) return;
                focused = focused || moved; presented = shown;
            }
            record.status = 'ready'; pending = undefined;
            getGridBounds(record.id);
            item.creationStatus = 'ready';
            record.heightSchedule?.();
            const noTiles = item.pbfSetup
                ? `${record.label}: 현재 화면에 ${definition.options.minLevel}–${definition.options.maxLevel}레벨의 표시할 타일이 없습니다.`
                : `${record.label}: 현재 화면에 표시할 타일이 없습니다.`;
            setMessage(presented === false ? noTiles
                : focused ? `${record.label} 미리보기를 생성했습니다.` : `${record.label} 미리보기를 생성했지만 표시 범위로 이동하지 못했습니다.`,
                presented !== false && focused);
            return record;
        }catch(reason){
            if(record && pending === record){pending = undefined; records.delete(record.id); void retire(record);}
            if(!hasTileRecords()) setTileUpdatesPaused(false, false);
            if(operation === controller && !controller.signal.aborted){
                item.creationStatus = 'error'; item.creationError = reason instanceof Error ? reason.message : String(reason);
                if(attempt) attempt.error = item.creationError;
            }
            failed(reason, controller);
        }
    }
    /**
     * @param {number} maxLevel 미리보기 최대 표시 레벨
     * @returns {Promise<boolean> | undefined} 화면 중앙이 상한보다 가까울 때만 거리를 다시 맞춥니다.
     */
    function refitPbfRange(maxLevel){
        const control = cameraControl?.controls, target = control?.target;
        const cache = app._drawArg?._cacheTiles;
        if(!target || !cache || typeof app.setCameraPosition !== 'function') return;
        const level = cache.items().reduce((highest, tile) => tile.visible === true && tile._rectangle?.contain(target.x, target.y)
            ? Math.max(highest, tile._rlevel) : highest, maxLevel);
        const distance = control.getFocalDistance();
        if(level <= maxLevel || !Number.isFinite(distance) || distance <= 0) return;
        // 실제로 분화한 레벨을 기준으로, 다음 한 단계의 분화 경계 밖으로 물러납니다.
        const next = Math.min(distance * 1.25 * 2 ** (level - maxLevel - 1), app.getCamera().far * 0.8);
        if(next > distance) return moveCamera(() => app.setCameraPosition(target.x, target.y, target.z, 0, 0, next, 0));
    }

    /**
     * 현재 화면에 필요한 타일이 합성과 부착을 마치고 실제로 그려질 때까지 기다립니다.
     * 화면 밖 타일은 제외하고 LOD 전환을 기다리는 자식도 포함해 부분 표시를 완료로 오인하지 않습니다.
     * 이동 뒤에도 타일 후보와 로드 요청이 비어 있으면 대기 시간을 두고 다시 확인합니다.
     * @param {object} record 표시할 미리보기
     * @param {AbortController} controller 현재 생성·선택 회차
     * @param {Promise<boolean>} positioning 표시 범위 이동의 완료 요청
     * @returns {Promise<boolean | undefined>} 표시 타일 유무, 타일 방식이 아니면 undefined
     * @throws {Error} 원본·합성 실패, 숨김·삭제·종료 또는 작업 취소
     */
    async function waitForPresentation(record, controller, positioning){
        const layer = record.wrapper.layer, surface = record.surface, cache = app._drawArg?._cacheTiles;
        if(typeof app.setRenderAfter !== 'function' || (!surface &&
            (!cache || !layer?.isTilePresentationParticipant || !layer.isTileRenderableReady || !layer.isTilePresentationVisible))) return;
        controller.signal.throwIfAborted();
        return new Promise((resolve, reject) => {
            const key = 'viewer-presentation-' + crypto.randomUUID(), signal = controller.signal;
            let previous, progressKey, emptyTimer, positioned = false, finished = false;
            const finish = (reason, shown) => {
                if(finished) return;
                finished = true;
                clearTimeout(emptyTimer);
                app.removeRenderAfter(key); signal.removeEventListener('abort', abort);
                if(reason) reject(reason); else resolve(shown);
            };
            const abort = () => finish(signal.reason || new DOMException('화면 표시가 취소되었습니다.', 'AbortError'));
            // 첫 타일 선택이 렌더 콜백보다 늦어질 수 있고, 빈 화면은 새 프레임을 요청하지 않을 수 있습니다.
            const scheduleEmptyCheck = () => {if(emptyTimer === undefined) emptyTimer = setTimeout(() => checkPresentation(true), 750);};
            /** @param {boolean} [emptyWaitElapsed=false] 빈 화면을 다시 판정하는 시점인지 여부 */
            function checkPresentation(emptyWaitElapsed = false){
                if(emptyWaitElapsed) emptyTimer = undefined;
                try {
                    signal.throwIfAborted();
                    if(disposed || operation !== controller || records.get(record.id) !== record){finish(undefined, false); return;}
                    if(record.error) throw new Error(record.error);
                    if(layer.isDisposed?.() || (surface ? surface.root.visible === false : layer.getVisible?.() === false)) throw new Error('레이어 표시가 중단되었습니다.');
                    if(tileUpdatesPaused){previous = undefined; return;}
                    const candidates = surface ? surface.root.children.filter(mesh => mesh.visible !== false)
                        : cache.items().filter(tile => !tile._disposed && (tile.visible === true || tile._lodPresentPending === true));
                    const loading = surface ? (surface.getState?.().loading ? 1 : 0) : layer.getLoadingTile?.() || 0;
                    const empty = candidates.length === 0 && loading === 0;
                    if(emptyWaitElapsed){if(empty) finish(undefined, false); return;}
                    if(positioned && empty) scheduleEmptyCheck();
                    else if(emptyTimer !== undefined){clearTimeout(emptyTimer); emptyTimer = undefined;}
                    const tiles = surface ? candidates : candidates.filter(tile => layer.isTilePresentationParticipant(tile));
                    let completed = 0;
                    for(const tile of tiles){
                        if(surface ? surface.root.visible !== false : layer.isTileRenderableReady(tile) && layer.isTilePresentationVisible(tile)) completed++;
                        else if(app.getTerrainDecalManager?.()?.getTerrainTileReadinessSnapshot(tile._key).currentRevisionFailed){
                            throw new Error('타일을 화면에 합성하지 못했습니다. 데이터를 다시 열어주세요.');
                        }
                    }
                    const ready = positioned && candidates.length > 0 && completed === tiles.length && loading === 0;
                    if(ready && previous?.size === tiles.length && tiles.every(tile => previous.has(tile))){
                        finish(undefined, tiles.length > 0); return;
                    }
                    previous = ready ? new Set(tiles) : undefined;
                    const next = `${completed}/${tiles.length}/${loading}/${ready}`;
                    if(progressKey !== next){
                        progressKey = next;
                        progress = completed < tiles.length ? {phase: 'presentation', completed, total: tiles.length} : undefined;
                        setMessage(!positioned && completed === tiles.length ? `${record.label} 표시 범위로 이동하고 타일을 준비하는 중입니다.`
                            : ready ? `${record.label} 화면 반영을 확인하는 중입니다.`
                            : loading > 0 && completed === tiles.length ? `${record.label} 타일 데이터를 읽는 중입니다. (${loading}개 대기)`
                            : `${record.label} 타일을 화면에 표시하는 중입니다.${tiles.length ? ` (${completed}/${tiles.length})` : ''}`);
                        notify();
                    }
                    if(ready) app.setUpdateDate();
                }catch(reason){finish(reason);}
            }
            app.setRenderAfter(key, (_renderer, _scene, camera) => {
                if(camera === app.getCamera()) checkPresentation();
            });
            signal.addEventListener('abort', abort, {once: true});
            positioning.then(() => {
                if(finished) return;
                positioned = true; previous = undefined; scheduleEmptyCheck(); app.setUpdateDate();
            }, finish);
            app.setUpdateDate();
        });
    }
    /**
     * 이동을 마친 화면의 원본 고도 타일만 갱신하고 진행 상태를 기존 화면에 전달합니다.
     * @param {object} record 고도 미리보기
     * @returns {void}
     */
    function trackHeight(record){
        const HEIGHT_REFRESH_DELAY_MS = 250;
        const surface = record.surface, control = app.getMapControl();
        let timer;
        const current = () => !disposed && records.get(record.id) === record && record.visible && record.status === 'ready';
        const schedule = () => {
            if(!current() || tileUpdatesPaused || app.isStopUpdate?.() || timer !== undefined || !surface.refresh) return;
            timer = setTimeout(() => {
                timer = undefined;
                if(!current() || busy || tileUpdatesPaused || app.isStopUpdate?.()) return;
                const bounds = heightViewBounds(record);
                if(bounds) void surface.refresh(bounds).catch(() => {if(current()) notify();});
                else surface.cancel?.();
            }, HEIGHT_REFRESH_DELAY_MS);
        };
        const unsubscribe = surface.subscribe?.(() => {if(!disposed && records.get(record.id) === record) notify();});
        control.addEventListener?.('change', schedule);
        record.heightSchedule = schedule;
        record.heightPause = () => {clearTimeout(timer); timer = undefined;};
        record.heightCleanup = () => {
            clearTimeout(timer); timer = undefined;
            control.removeEventListener?.('change', schedule); unsubscribe?.();
        };
    }
    /**
     * 카메라 절두체로 원본 데이터 영역의 수평면을 잘라 현재 확인하는 영역을 계산합니다.
     * 지평선이 걸리는 비스듬한 시점도 데이터 범위 밖 파일을 요청하지 않습니다.
     * @param {object} record 고도 미리보기
     * @returns {object | undefined} EPSG:3857 화면 영역 또는 화면에 데이터가 없는 경우 undefined
     */
    function heightViewBounds(record){
        const THREE = GeOnDT.THREE, camera = app.getCamera(), bounds = record.wrapper.getLayerBounds?.();
        if(!bounds || !camera || !THREE.Frustum) return;
        camera.updateWorldMatrix(true, false);
        const z = app.getMapControl().target?.z || 0;
        let polygon = [[bounds.min.x, bounds.min.y], [bounds.max.x, bounds.min.y], [bounds.max.x, bounds.max.y], [bounds.min.x, bounds.max.y]]
            .map(([x, y]) => new THREE.Vector3(x, y, z));
        const matrix = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const frustum = new THREE.Frustum().setFromProjectionMatrix(matrix);
        for(const plane of frustum.planes){
            const clipped = [];
            for(let i = 0; i < polygon.length; i++){
                const a = polygon[i], b = polygon[(i + 1) % polygon.length];
                const da = plane.distanceToPoint(a), db = plane.distanceToPoint(b);
                if(da >= 0) clipped.push(a);
                if((da >= 0) !== (db >= 0)) clipped.push(a.clone().lerp(b, da / (da - db)));
            }
            polygon = clipped;
            if(!polygon.length) return;
        }
        const visible = {min: {x: Math.min(...polygon.map(point => point.x)), y: Math.min(...polygon.map(point => point.y))},
            max: {x: Math.max(...polygon.map(point => point.x)), y: Math.max(...polygon.map(point => point.y))}};
        if(visible.max.x > visible.min.x && visible.max.y > visible.min.y) return visible;
    }
    /**
     * 선택 미리보기의 표시 상태를 바꾸며 다른 미리보기는 유지합니다.
     * @param {string} id 미리보기 식별자
     * @param {boolean} visible 표시 여부
     * @returns {Promise<void>} 표시 요청 적용 완료
     */
    async function show(id, visible){
        const record = records.get(id);
        if(!record || record.status === 'loading') return;
        // @example-code:start viewer.display
        if(record.surface) record.surface.show(visible); else await record.wrapper.show(visible);
        // @example-code:end viewer.display
        if(records.get(id) !== record || disposed) return;
        if(!visible && record.inspector?.getState().animations.playing) record.inspector.animationPause();
        if(!visible) {
            if(pickedObject?.recordId === id) pickedObject = undefined;
            record.inspector?.clearHighlights?.();
        }
        record.visible = record.surface ? visible : record.wrapper.isShow; notify();
        if(visible) record.heightSchedule?.();
    }
    /** @param {string} id 미리보기 식별자 @returns {object | undefined} 실제 배치 높이를 반영한 데이터 전체 경계 */
    function getLayerBounds(id){
        const wrapper = records.get(id)?.wrapper;
        return wrapper?.getLayerBounds?.() || wrapper?.getBoundingBox?.();
    }

    /** @param {string} id 미리보기 식별자 @returns {import('three').Box3 | undefined} 로드 시점의 유효한 격자 경계 */
    function getGridBounds(id){
        const record = records.get(id);
        if(record?.status !== 'ready') return;
        if(record.gridBounds) return record.gridBounds;
        const {getBoundsIssue} = files.Placement;
        const validGridBounds = bounds => {
            const issue = getBoundsIssue(bounds);
            return issue !== 'invalid' && issue !== 'height';
        };
        const model = modelTypes.has(record.definition.type);
        let bounds = model ? record.inspector?.getState().stats?.bounds : undefined;
        if(!validGridBounds(bounds)) bounds = getLayerBounds(id);
        if(model && !validGridBounds(bounds)){
            const root = getDisplayRoot(id);
            if(root) bounds = new GeOnDT.THREE.Box3().setFromObject(root);
        }
        if(validGridBounds(bounds)) record.gridBounds = new GeOnDT.THREE.Box3().copy(bounds);
        return record.gridBounds;
    }

    /**
     * @param {string} id 선택한 데이터
     * @returns {import('three').Box3 | undefined} 현재 카메라와 무관한 데이터 경계
     */
    function getDatasetGridBounds(id){
        const record = records.get(id);
        if(record?.status !== 'ready') return;
        if(!isLocalPbf(record)) return getGridBounds(id);
        if(record.datasetGridBounds) return record.datasetGridBounds;
        const extent = record.definition.options.geoExtent;
        if(!Array.isArray(extent) || extent.length !== 4 || !extent.every(Number.isFinite)) return;
        const [west, south, east, north] = extent;
        if(west > east || south > north) return;
        const min = app.geographicToVector3?.({x: west, y: south, z: 0});
        const max = app.geographicToVector3?.({x: east, y: north, z: 0});
        const issue = files.Placement.getBoundsIssue({min, max});
        if(issue !== 'invalid' && issue !== 'height'){
            record.datasetGridBounds = new GeOnDT.THREE.Box3().copy({min, max});
            return record.datasetGridBounds;
        }
    }

    /**
     * 표시 경계의 중심과 확인된 원본 배치 좌표를 구합니다.
     * @param {object} record 선택한 미리보기
     * @param {object | undefined} height 고도 타일의 원본 표본 정보
     * @returns {object | undefined} 화면에 표시할 위치
     */
    function getInspectionPosition(record, height){
        if(record.status !== 'ready') return;
        const bounds = height ? getLayerBounds(record.id) : getGridBounds(record.id);
        const {min, max} = bounds || {};
        const center = min && max && ['x', 'y'].every(axis => Number.isFinite(min[axis])
            && Number.isFinite(max[axis]) && min[axis] <= max[axis]) ?
            {x: min.x / 2 + max.x / 2, y: min.y / 2 + max.y / 2,
                z: height ? 0 : min.z / 2 + max.z / 2} : undefined;
        const geographic = center && app.vector3ToGeoGraphic?.(center);
        const validGeographic = geographic && [geographic.x, geographic.y, geographic.z].every(Number.isFinite)
            && Math.abs(geographic.x) <= 180 && Math.abs(geographic.y) <= 90;
        const original = record.item.hasLocation ? record.item.options?.location : undefined;
        const position = validGeographic ? geographic : center;
        return {center: position && {x: position.x, y: position.y, z: height ? undefined : position.z},
            geographic: Boolean(validGeographic), placed: record.definition.quickPlacement?.local === true,
            original: original && [original.x, original.y, original.z].every(Number.isFinite) ? original : undefined};
    }

    /** @param {string} id 미리보기 식별자 @returns {import('three').Object3D | undefined} 환경설정을 적용할 실제 표시 객체 */
    function getDisplayRoot(id){
        const record = records.get(id), layer = record?.wrapper.layer;
        return record?.surface?.root || layer?._object || layer?.getGroup?.() || layer?.getScene?.();
    }

    /** @template T @param {() => Promise<T>} move SDK 카메라 이동 요청 @returns {Promise<T>} 현재 예제가 시작한 이동의 결과 */
    function moveCamera(move){return cameraControl ? cameraControl.position(move) : move();}

    /**
     * 선택 미리보기 또는 표시 중인 전체 결과 범위로 이동합니다.
     * @param {string} [id] 생략하면 표시 중인 전체 결과
     * @param {AbortSignal} [signal] 생성 회차의 취소 신호
     * @param {import('three').Box3} [meshBounds] 선택한 메시의 월드 경계
     * @returns {Promise<boolean>} 현재 요청이 생성 결과의 범위로 이동했는지 여부
     */
    async function fit(id, signal, meshBounds){
        const version = ++fitVersion;
        const selected = id ? [records.get(id)].filter(Boolean) : Array.from(records.values()).filter(record => record.visible);
        const ready = selected.filter(record => record.status !== 'loading');
        const current = () => !disposed && !signal?.aborted && version === fitVersion
            && ready.every(record => records.get(record.id) === record);
        if(!ready.length || !current()) return false;
        const camera = app.getCamera?.();
        const modelFit = camera?.isPerspectiveCamera && (!!meshBounds || ready.every(record =>
            record.surface || modelTypes.has(record.definition.type)));
        const {getBoundsIssue} = files.Placement;
        const bounds = meshBounds ? [meshBounds] : ready.map(record => {
            const actual = modelFit ? record.inspector?.getState().stats?.bounds : undefined;
            return getBoundsIssue(actual) === 'invalid' ? getLayerBounds(record.id) : actual;
        });
        const issues = bounds.map(getBoundsIssue);
        // 손상된 높이로 SDK 이동이나 거리·절단면 설정을 시작하지 않습니다.
        if(issues.includes('height') || (meshBounds && issues.includes('invalid'))) return false;
        if(camera?.isPerspectiveCamera && !issues.includes('invalid')){
            const min = {}, max = {}, center = {};
            for(const axis of ['x', 'y', 'z']){
                min[axis] = Math.min(...bounds.map(box => box.min[axis]));
                max[axis] = Math.max(...bounds.map(box => box.max[axis]));
                center[axis] = min[axis] + (max[axis] - min[axis]) / 2;
            }
            const issue = getBoundsIssue({min, max});
            if(issue === 'height') return false;
            if(!issue){
                const radius = Math.max(1, Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) / 2);
                // 양쪽 패널 사이에서도 모델 전체와 높이를 확인할 수 있는 비스듬한 시점을 사용합니다.
                const vertical = camera.fov * Math.PI / 360;
                const horizontal = Math.atan(Math.tan(vertical) * (camera.aspect > 0 ? camera.aspect : 1));
                const distance = radius / Math.sin(Math.min(vertical, horizontal)) * 1.25;
                cameraControl?.prepareMove();
                cameraControl?.setZoomRange(distance, radius, ready.every(record => modelTypes.has(record.definition.type)));
                const buildingLevel = !meshBounds && id && ready[0].definition.type === 'U3F' ? ready[0].definition.options?.minlevel : undefined;
                const tileSpan = Number.isInteger(buildingLevel) ? app.getResolutionFromZoom?.(buildingLevel) : undefined;
                const buildingFit = Number.isFinite(tileSpan) && tileSpan > 0;
                if((modelFit || buildingFit) && typeof app.setCameraPosition === 'function'){
                    // 도시 전체 경계에서 시작하면 건물 레벨까지 타일이 분화하지 않습니다.
                    const startDistance = buildingFit ? Math.min(distance, tileSpan) : distance;
                    if(buildingFit) center.z = min.z;
                    await moveCamera(() => app.setCameraPosition(center.x, center.y, center.z, 35, 55, startDistance, 0));
                    if(!current()) return false;
                    cameraControl?.focus(center);
                    return true;
                }
            }
        }
        cameraControl?.prepareMove();
        const moved = meshBounds ? await moveCamera(() => app.fitExtentToBoundingBox(meshBounds, false)) !== false
            : await moveCamera(() => files.Placement.fit(app, ready.map(record => record.wrapper), signal));
        if(current() && moved) cameraControl?.focus();
        return current() && moved;
    }
    /**
     * 레이어·진행 요청·파일 세션을 같은 소유권으로 정리합니다.
     * @param {string} id 삭제할 미리보기
     * @param {boolean} [announce=true] 삭제 완료를 별도로 표시할지 여부
     * @returns {Promise<void>} 비동기 자원 정리 완료
     */
    async function remove(id, announce = true){
        const record = records.get(id);
        if(!record) return;
        const cancelled = record === pending;
        if(cancelled) cancel(false);
        records.delete(id);
        if(outputSetup?.record === record) outputSetup = undefined;
        const attempt = attempts.get(record.item.key)?.get(record.inputKey);
        if(attempt?.recordId === id){
            attempt.recordId = undefined;
            attempt.removed = true;
            const item = items.find(item => item.key === record.item.key);
            if(item && (record.definition.serviceUrl || inputKey(item, currentOptions(item)) === record.inputKey)){
                item.creationStatus = 'removed';
                item.creationError = '';
            }
        }
        if(!hasTileRecords()) setTileUpdatesPaused(false, false);
        if(!records.size) cameraControl?.clearFocus();
        // @example-code:start viewer.dispose
        await retire(record);
        // @example-code:end viewer.dispose
        if(selectedRecordId === id) selectedRecordId = '';
        if(announce) setMessage(`${record.label} 미리보기를 삭제했습니다.`, true);
        notify();
    }
    /**
     * 파일 분석 결과와 같은 원본에서 생성한 미리보기를 정리합니다.
     * @param {string} key 분석 항목 키. 생성 후보가 없는 진단은 빈 문자열입니다.
     * @param {string} path 진단 전용 항목의 상대 경로
     * @returns {Promise<void>} 연결된 미리보기의 자원 정리 완료
     */
    async function removeFile(key, path){
        if(disposed || busy || modelSelectionRequired || outputSetup) return;
        const list = key ? items : standaloneDiagnostics;
        const index = list.findIndex(item => key ? item.key === key : item.path === path);
        if(index < 0) return;
        const [item] = list.splice(index, 1);
        if(key){
            automaticKeys.delete(key);
            drafts.delete(key);
            attempts.delete(key);
            if(selectedKey === key) selectedKey = (items[index] || items[index - 1])?.key || '';
        }
        // 다른 항목을 다시 생성할 때도 같은 폴더나 보조 파일을 사용할 수 있습니다.
        if(!items.length){selectedFiles = []; directories = [];}
        const cleanup = key ? Array.from(records.values()).filter(record => sameSource(record.item, item))
            .map(record => remove(record.id, false)) : [];
        error = '';
        setMessage((item.path || item.label) + ' 항목을 삭제했습니다.', true);
        notify();
        await Promise.all(cleanup);
    }
    /**
     * 이전 분석 회차에서 연 미리보기도 보유한 원본 파일로 새 설정을 적용합니다.
     * @param {object} record 설정할 미리보기
     * @param {object} input 검증한 설정
     * @param {object} definition 그 미리보기의 원본 파일과 폴더를 사용한 생성 정의
     * @param {string} key 정규화한 설정 키
     * @returns {Promise<void>} 새 설정의 표시 완료
     */
    async function configurePreviousRecord(record, input, definition, key){
        const controller = begin('미리보기 설정을 적용하는 중입니다.');
        const replacing = isLocalPbf(record), wasVisible = record.visible;
        let replacement;
        try {
            if(replacing && wasVisible) await show(record.id, false);
            if(disposed || operation !== controller || controller.signal.aborted) return;
            replacement = await createItem({...record.item}, input, definition, key, controller, null);
            if(replacing && replacement) await remove(record.id, false);
        }catch(reason){failed(reason, controller);}
        finally {
            try {
                if(replacing && !replacement && wasVisible && !disposed && records.get(record.id) === record
                    && (!operation || operation === controller)) await show(record.id, true);
            }catch(reason){failed(reason, controller);}
            finally {if(operation === controller){busy = false; progress = undefined; operation = undefined; notify();}}
        }
    }

    /** 모든 미리보기와 분석 파일 참조를 정리합니다. @returns {Promise<void>} 정리 완료 */
    async function clear(){
        setTileUpdatesPaused(false, false);
        cancel(false);
        cameraControl?.clearFocus();
        const remaining = Array.from(records.keys());
        selectedFiles = []; directories = []; items = []; standaloneDiagnostics = []; selectedKey = ''; selectedRecordId = ''; outputSetup = undefined;
        drafts.clear(); attempts.clear(); automaticKeys.clear();
        setMessage('미리보기와 선택 파일을 모두 정리했습니다.', true); error = ''; notify();
        const results = await Promise.allSettled(remaining.map(remove));
        results.push(...await Promise.allSettled(Array.from(retiring.keys())));
        const failures = results.filter(result => result.status === 'rejected');
        if(failures.length && !operation){error = failures.map(result => String(result.reason)).join('\n'); notify();}
    }
    /**
     * 서버 없이 실행 가능한 모델·도형 파일 묶음을 준비합니다.
     * @param {'obj' | 'gltf' | 'geojson'} id 샘플 종류
     * @returns {Promise<void>} 분석과 미리보기 생성 완료
     */
    async function loadSample(id){
        const existing = Array.from(records.values()).find(record => record.sampleId === id && record.status === 'ready');
        if(existing) return view(existing.id);
        if(id === 'height'){
            const controller = begin('고도 서비스의 표본을 읽는 중입니다.');
            const url = `${GeOnDT_Proxy_Prefix}/data/height/test19/19`;
            const label = '고도 데이터', options = {baseurl: url, ext: '.umf', reverseY: true};
            const item = {key: 'height-test19', sampleId: id, kind: 'height', label, selectedType: 'Height', candidates: [{type: 'Height'}], hasLocation: true, options};
            const input = {type: 'Height'}, key = item.key;
            const definition = {type: 'Height', label, serviceUrl: url, options: {...options, needXml: true, show: false}};
            attempts.set(item.key, new Map([[key, {}]]));
            items = [item]; standaloneDiagnostics = []; selectedKey = item.key; selectedFiles = []; directories = [];
            try {
                for(const record of records.values()) {await show(record.id, false); controller.signal.throwIfAborted();}
                await createItem(item, input, definition, key, controller);
                if(records.get(selectedRecordId)?.item.key === item.key) records.get(selectedRecordId).sampleId = id;
            } finally {if(operation === controller){operation = undefined; busy = false; notify();}}
            return;
        }
        const list = sampleFiles(id);
        if(await openFiles(list)){
            const record = records.get(selectedRecordId);
            if(record?.definition.quickSource.files.some(entry => entry.file === list[0].file)){
                record.sampleId = id; notify();
            }
        }
    }
    /**
     * 목록에서 고른 미리보기로 이동하며 같이 표시할 PBF 레이어는 유지합니다.
     * @param {string} id 기존 미리보기 식별자
     * @returns {Promise<void>} 표시 전환과 범위 이동 완료
     */
    async function view(id){
        const record = records.get(id);
        if(!record || record.status !== 'ready') return;
        const controller = begin('선택한 데이터를 표시하는 중입니다.');
        const current = () => !disposed && operation === controller && !controller.signal.aborted && records.get(id) === record;
        try {
            for(const other of records.values()){
                if(other !== record && other.visible && !(isLocalPbf(record) && isLocalPbf(other))) await show(other.id, false);
                if(!current()) return;
            }
            await show(id, true);
            if(!current()) return;
            selectedRecordId = id; selectedKey = items.some(item => sameSource(item, record.item)) ? record.item.key : '';
            const positioning = fit(id, controller.signal);
            const [, presented] = await Promise.all([positioning, waitForPresentation(record, controller, positioning)]);
            if(current()) setMessage(presented === false ? `${record.label}: 현재 화면에 표시할 타일이 없습니다.` : `${record.label} 데이터를 표시했습니다.`, presented !== false);
        }catch(reason){failed(reason, controller);}
        finally {if(operation === controller){busy = false; progress = undefined; operation = undefined; notify();}}
    }
    /** @returns {boolean} 정점 고정은 유지하고 화면에서 선택한 객체의 정보와 강조만 해제했는지 여부 */
    function clearPickedObject(){
        if(!pickedObject) return false;
        const {recordId} = pickedObject;
        pickedObject = undefined;
        records.get(recordId)?.inspector?.clearSelectionHighlight?.();
        return true;
    }
    /**
     * @param {{x:number,y:number}} ndc 화면 정규 좌표
     * @param {'object'|'material'} [mode='object'] 객체 선택 또는 클릭한 면의 재질 선택
     * @returns {boolean} 화면에서 가장 가까운 객체를 선택했는지 여부
     */
    function pickObject(ndc, mode = 'object'){
        if(disposed || busy) return false;
        let nearest, owner;
        for(const record of records.values()){
            if(!canPickFrom(record)) continue;
            const hit = record.inspector.pickObject(ndc);
            if(hit && (!nearest || hit.distance < nearest.distance)) {nearest = hit; owner = record;}
        }
        if(!nearest){
            if(clearPickedObject()) notify();
            return false;
        }
        const previous = records.get(selectedRecordId);
        previous?.inspector?.clearHighlights?.();
        if(mode === 'material') owner.inspector.selectMesh(nearest.id, nearest.materialId, nearest.surface);
        else owner.inspector.selectMesh(nearest.id);
        selectedRecordId = owner.id;
        selectedKey = items.some(item => sameSource(item, owner.item)) ? owner.item.key : '';
        pickedObject = {recordId: owner.id, id: nearest.id};
        notify();
        return true;
    }
    /**
     * 현재 선택한 데이터의 실제 지원 기능만 검사 패널에서 실행합니다.
     * @param {string} action 검사기의 공개 조작 이름
     * @param {...unknown} args 선택 메시·재질·재생 설정
     * @returns {Promise<void>} 조작과 화면 갱신 완료
     * @throws {Error} 선택한 데이터나 조작이 없는 경우
     */
    async function inspect(action, ...args){
        const record = records.get(selectedRecordId);
        const actions = ['selectMesh', 'highlightMesh', 'setMeshVisible', 'isolateMesh', 'showAllMeshes', 'setAllMeshesVisible', 'fitMesh', 'setWireframe', 'setOpacity', 'setMeshOpacity', 'setMeshWireframe',
            'highlightVertex', 'pickGeometry', 'highlightTexture', 'clearGeometryPreview', 'clearGeometryHighlight',
            'selectMaterial', 'setMaterialVisible', 'selectTexture', 'animationSelect', 'animationPlay', 'animationPause', 'animationStop', 'animationSeek', 'animationSpeed', 'animationLoop'];
        if(!record?.inspector || !actions.includes(action)) throw new Error('생성한 데이터를 선택하고 사용할 수 있는 기능을 확인해주세요.');
        if(action === 'setAllMeshesVisible' && !record.visible) return;
        // @example-code:start viewer.inspect
        const clickSelection = action === 'pickGeometry' ? pickedObject : undefined;
        const result = action === 'fitMesh' ? await record.inspector.fitMesh(args[0], box => fit(record.id, undefined, box))
            : await record.inspector[action](...args);
        if(!disposed && records.get(record.id) === record){
            if(result === false && clickSelection?.recordId === record.id && pickedObject === clickSelection && selectedRecordId === record.id) clearPickedObject();
            notify();
        }
        // @example-code:end viewer.inspect
    }
    const example = {
        getCameraControls: () => app.getMapControl(),
        /** @param {number} x 좌우 회전량(라디안) @param {number} y 상하 회전량(라디안) @returns {void} 축 위젯의 드래그를 현재 컨트롤러에 적용합니다. */
        rotateView(x, y){cameraControl?.rotateView(x, y);},
        getState: () => getState(), getLayerBounds, getGridBounds, getDatasetGridBounds, getDisplayRoot,
        /**
         * @param {'mesh'|'dataset'} kind 경계 종류
         * @param {boolean} visible 경계 상자 표시 여부
         * @param {string} [targetId] 데이터 식별자 또는 선택한 데이터의 메시 식별자
         * @returns {void}
         */
        setBoundsVisible(kind, visible, targetId){
            if(disposed || busy || !boundsScene || (kind !== 'mesh' && kind !== 'dataset')) return;
            const record = records.get(kind === 'dataset' ? targetId || selectedRecordId : selectedRecordId);
            if(record?.status !== 'ready') return;
            if(kind === 'dataset'){
                if(visible && !getDatasetGridBounds(record.id)) return;
                record.datasetBoundsEnabled = visible;
                if(!visible) record.datasetBoundsHelper = updateBoundsHelper(record.datasetBoundsHelper, undefined, 'dataset');
            }else{
                const inspection = record.inspector?.getState();
                const id = targetId || inspection?.selectedMeshId;
                if(visible){
                    const mesh = inspection?.meshes?.find(value => value.id === id);
                    if(!validMeshBounds(mesh?.bounds)) return;
                    const displays = record.meshBounds ??= new Map();
                    if(!displays.has(id)) displays.set(id, undefined);
                }else{
                    updateBoundsHelper(record.meshBounds?.get(id), undefined, 'mesh');
                    record.meshBounds?.delete(id);
                }
            }
            notify();
        },
        /** @param {boolean} visible 선택한 데이터의 메시 경계 상자를 모두 켤지 여부 @returns {void} */
        setAllMeshBoundsVisible(visible){
            if(disposed || busy || !boundsScene) return;
            const record = records.get(selectedRecordId);
            if(record?.status !== 'ready' || !record.visible) return;
            if(visible){
                const displays = record.meshBounds ??= new Map();
                for(const mesh of record.inspector?.getState().meshes || []){
                    if(!displays.has(mesh.id) && validMeshBounds(mesh.bounds)) displays.set(mesh.id, undefined);
                }
            }else{
                for(const helper of record.meshBounds?.values() || []) updateBoundsHelper(helper, undefined, 'mesh');
                record.meshBounds?.clear();
            }
            notify();
        },
        getInputRules: files.Definition.inputRules,
        /** @param {string} name 속성 이름 @param {number} start 시작 행 @param {number} [size=32] 요청 행 수 @returns {object | null} 선택 형상의 실제 속성 값 */
        readGeometry(name, start, size = 32){return records.get(selectedRecordId)?.inspector?.readGeometry(name, start, size) || null;},
        /** @param {object} target 화면 정규 좌표를 받을 벡터 @returns {boolean} 선택한 정점의 라벨 표시 여부 */
        projectVertex(target){
            const record = records.get(selectedRecordId);
            return !!record?.visible && record.inspector?.projectVertex(target) === true;
        },
        /** @param {{x:number,y:number}} ndc 화면 정규 좌표 @returns {number | null} 표시 중인 지형의 지점 표고(m) */
        readHeight(ndc){
            const record = records.get(selectedRecordId);
            return !disposed && !busy && record?.visible ? record.surface?.heightAt(ndc, app.getCamera()) ?? null : null;
        },
        /**
         * 원본 정점·표고는 유지하고 선택 지형의 표시 높이만 변경합니다.
         * @param {number} value 1~100 사이의 표시용 높이 배율
         * @returns {void}
         * @throws {Error} 선택한 고도 표면이 없거나 배율이 허용 범위를 벗어난 경우
         */
        setHeightScale(value){
            const record = records.get(selectedRecordId);
            if(!record?.surface) throw new Error('고도 데이터를 먼저 선택해주세요.');
            record.surface.setVerticalScale(value); record.heightSchedule?.();
        },
        subscribe(listener){listeners.add(listener); return () => listeners.delete(listener);},
        openFiles, openDirectory, openDrop, loadSample, createSelected, cancel, clear, remove, removeFile, show, fit, view, inspect, pickObject,
        /**
         * @param {string} key 현재 분석 항목의 키
         * @returns {string | undefined} 같은 원본에서 생성된 표시 준비 완료 미리보기의 식별자
         */
        getReadyRecordId(key){
            const item = items.find(value => value.key === key);
            if(!item) return;
            for(const record of records.values()){
                if(record.status === 'ready' && sameSource(record.item, item)) return record.id;
            }
        },
        /** @param {string} [key] 설정 창에서 확인할 항목 @returns {void} 선택한 데이터의 설정 창을 엽니다. */
        openOutputSetup(key = selectedKey){
            const item = items.find(value => value.key === key && value.outputChoice);
            if(busy || !item) return;
            if(selectedKey !== key){selectedKey = key; selectedRecordId = '';}
            outputSetup = {item}; notify();
        },
        /** @param {string} id 미리보기 식별자 */
        openRecordOutputSetup(id){
            const record = records.get(id);
            if(busy || !canConfigureRecord(record)) return;
            outputSetup = {item: record.item, record}; notify();
        },
        dismissOutputSetup(){
            const deferredImport = outputSetup?.items ? undefined : outputSetup?.deferredImport;
            outputSetup = undefined;
            if(deferredImport && !busy) return createPreviews(false, undefined, deferredImport);
            notify();
        },
        /** @param {object} input 창에서 확인한 생성 방식과 옵션 @returns {Promise<void>} 검증 후 선택한 데이터를 생성합니다. */
        async createConfiguredPreview(input){
            if(busy || !outputSetup) return;
            const {item: requested, record} = outputSetup;
            const active = record ? items.find(value => sameSource(value, requested)) : requested;
            const item = active || requested;
            const options = {...(record?.input || currentOptions(item)), ...input};
            const source = record?.definition.quickSource;
            const definition = buildPreviewDefinition(item, options, {app, files: source?.files || selectedFiles,
                directories: source?.directories || directories});
            if(outputSetup.items) return createSequentialPreview(outputSetup, options);
            if(record){
                const key = inputKey(item, options);
                const existing = Array.from(records.values()).find(value => value.status === 'ready'
                    && sameSource(value.item, item) && value.inputKey === key);
                outputSetup = undefined;
                if(existing){selectedRecordId = existing.id; notify(); return;}
                if(!active) return configurePreviousRecord(record, options, definition, key);
            }
            selectedKey = item.key; selectedRecordId = '';
            item.manualOutput = true;
            automaticKeys.delete(item.key);
            drafts.set(item.key, options);
            await createSelected();
        },
        /** @param {string} key 사용자가 고른 모델 항목 @returns {Promise<void>} 선택 모델의 생성·표시 완료 */
        async chooseModel(key){
            const item = items.find(item => item.key === key && item.kind === 'model');
            if(!item) throw new Error('불러올 모델을 선택해주세요.');
            if(busy) return;
            selectedKey = key; selectedRecordId = '';
            await createSelected();
        },
        /** @param {string} axis 부호와 축 이름 @returns {Promise<void>} 모델 중심과 거리를 유지한 축 방향 이동 */
        async orientAxis(axis){
            const angles = {x: [90, 90], '-x': [270, 90], y: [180, 90], '-y': [0, 90], z: [0, .1], '-z': [0, 179.9]};
            if(!angles[axis]) return;
            const control = cameraControl?.controls;
            if(!control) return;
            const version = ++fitVersion, target = control.target.clone();
            cameraControl.prepareMove();
            await moveCamera(() => app.setCameraPosition(target.x, target.y, target.z, ...angles[axis], control.getFocalDistance(), 200));
            if(disposed || version !== fitVersion) return;
            cameraControl.focus(target); notify();
        },
        setAutoRotate(value){if(!canPauseTiles()){cameraControl?.setAutoRotate(value); notify();}},
        /** @param {boolean} pressed 확대·축소 버튼을 누르고 있는지 여부 @returns {void} 조작 후 자동 회전 대기 시간을 다시 시작합니다. */
        setZoomButtonPressed(pressed){cameraControl?.setZoomButtonPressed(pressed);},
        setCameraPreset(value){cameraControl?.setPreset(value); notify();},
        setWheelZoomSpeed(value){cameraControl?.setZoomSpeed(value); notify();},
        setTileUpdatesPaused,
        /** @param {'realistic'|'solid'|'normals'|'wireframe'} mode 전체 보기 방식 @returns {void} 기존 자료와 이후 생성 자료의 화면 표현을 선택합니다. */
        setShadingMode(mode){
            if(!['realistic', 'solid', 'normals', 'wireframe'].includes(mode)) throw new Error('지원하지 않는 보기 방식입니다.');
            shadingMode = mode; for(const record of records.values()) record.inspector?.setShadingMode?.(mode); notify();
        },
        selectItem(key){records.get(selectedRecordId)?.inspector?.clearHighlights?.(); selectedKey = key; selectedRecordId = ''; notify();},
        selectRecord(id){if(id !== selectedRecordId) records.get(selectedRecordId)?.inspector?.clearHighlights?.(); selectedRecordId = records.has(id) ? id : ''; notify();},
        /** @param {object} input 변경한 생성 입력 @returns {Promise<void>} 필수값을 충족한 파일의 자동 표시 완료 */
        async setOptions(input){
            drafts.set(selectedKey, {...drafts.get(selectedKey), ...input}); settingsVersion++;
            selectedRecordId = ''; notify();
            if(automatic && automatic.controller === operation) return automatic.promise;
            const item = selectedItem();
            if(!operation && item && !item.manualOutput && !modelSelectionRequired && automaticKeys.has(item.key)){
                if(item.error) throw new Error(item.error);
                await createPreviews();
            }
        },
        async dispose(){
            if(disposed) return;
            disposed = true; listeners.clear();
            try {await clear();} finally {
                if(app.setStopUpdate === stopUpdate){
                    if(stopDescriptor) Object.defineProperty(app, 'setStopUpdate', stopDescriptor);
                    else delete app.setStopUpdate;
                    originalStop.call(app, externalStop);
                }
                cameraControl?.dispose();
            }
        }
    };
    return example;
}

/**
 * 모델의 상대 경로·재질·지리 좌표를 확인할 수 있는 자체 제작 표본을 만듭니다.
 * @param {string} kind 샘플 종류
 * @returns {Array<{path:string,file:File}>} 서버 업로드가 없는 로컬 파일 묶음
 * @throws {Error} 지원하지 않는 샘플인 경우
 */
function sampleFiles(kind){
    const file = (path, data, type = 'text/plain') => ({path, file: new File([data], path.split('/').at(-1), {type})});
    if(kind === 'obj') return [
        file('OBJ 샘플/모델.obj', 'mtllib 재질.mtl\no Preview\nv -12 -12 0\nv 12 -12 0\nv 12 12 0\nv -12 12 0\nv 0 0 32\nusemtl clay\nf 1 2 5\nf 2 3 5\nf 3 4 5\nf 4 1 5\nf 4 3 2 1'),
        file('OBJ 샘플/재질.mtl', 'newmtl clay\nKd 0.83 0.38 0.19\nKa 0.15 0.15 0.15\nNs 20')
    ];
    if(kind === 'geojson') return [file('GeoJSON 샘플/구역.geojson', JSON.stringify({type: 'FeatureCollection',
        features: [{type: 'Feature', properties: {name: '미리보기 구역', height: 25}, geometry: {type: 'Polygon',
            coordinates: [[[126.9392,37.5198],[126.9398,37.5198],[126.9398,37.5202],[126.9392,37.5202],[126.9392,37.5198]]]}}]}), 'application/geo+json')];
    if(kind === 'gltf'){
        const positions = new Float32Array([-12,-12,0,12,-12,0,12,12,0,-12,12,0,0,0,32]);
        const indices = new Uint16Array([0,1,4,1,2,4,2,3,4,3,0,4,3,2,1,3,1,0]);
        const uv = new Float32Array([0,0,1,0,1,1,0,1,0.5,0.5]);
        const times = new Float32Array([0,2,4]), rotations = new Float32Array([0,0,0,1,0,0,1,0,0,0,0,1]);
        const arrays = [positions, indices, uv, times, rotations], bufferViews = [];
        const data = new Uint8Array(arrays.reduce((sum, array) => sum + array.byteLength, 0));
        let offset = 0;
        for(const array of arrays){
            bufferViews.push({buffer: 0, byteOffset: offset, byteLength: array.byteLength});
            data.set(new Uint8Array(array.buffer), offset); offset += array.byteLength;
        }
        const gltf = {asset: {version: '2.0'}, scene: 0, scenes: [{nodes: [0]}], nodes: [{name: 'PreviewModel', mesh: 0}],
            buffers: [{uri: '형상.bin', byteLength: data.byteLength}],
            bufferViews,
            accessors: [{bufferView: 0, componentType: 5126, count: 5, type: 'VEC3', min: [-12,-12,0], max: [12,12,32]},
                {bufferView: 1, componentType: 5123, count: indices.length, type: 'SCALAR'},
                {bufferView: 2, componentType: 5126, count: 5, type: 'VEC2'},
                {bufferView: 3, componentType: 5126, count: 3, type: 'SCALAR', min: [0], max: [4]},
                {bufferView: 4, componentType: 5126, count: 3, type: 'VEC4'}],
            images: [{uri: '무늬.png'}], textures: [{source: 0, name: '체크 무늬'}],
            materials: [{name: '미리보기 재질', doubleSided: true, pbrMetallicRoughness: {baseColorFactor: [0.35,0.7,0.9,1], baseColorTexture: {index: 0}, metallicFactor: 0, roughnessFactor: 0.7}}],
            meshes: [{name: '피라미드', primitives: [{attributes: {POSITION: 0, TEXCOORD_0: 2}, indices: 1, material: 0}]}],
            animations: [{name: '회전', samplers: [{input: 3, output: 4, interpolation: 'LINEAR'}], channels: [{sampler: 0, target: {node: 0, path: 'rotation'}}]}]};
        const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAALUlEQVR4nGP4+vXrf2Qc3z4bBROSZxgGBpCqAV1+OBgw8LEw8AbED3gsDLgBAFiJLy4DrXxCAAAAAElFTkSuQmCC'), letter => letter.charCodeAt(0));
        return [file('glTF 샘플/모델.gltf', JSON.stringify(gltf), 'model/gltf+json'), file('glTF 샘플/형상.bin', data, 'application/octet-stream'), file('glTF 샘플/무늬.png', png, 'image/png')];
    }
    throw new Error('알 수 없는 미리보기 샘플입니다.');
}

/**
 * 편집기 재실행과 페이지 종료 시 이 예제가 소유한 자원을 해제합니다.
 * @param {GeOnDTExampleContext} context 공식 예제 런타임
 * @param {object} example Viewer 상태와 동작
 * @returns {Promise<void>} 자원 정리 완료
 */
export async function dispose(context, example){await example?.dispose();}

/**
 * SDK 지도 컨트롤에 예제의 유휴 회전과 데이터별 거리 범위만 연결합니다.
 * @param {object} app 공식 예제 앱
 * @param {() => boolean} isBusy 파일 준비 또는 타일 제어로 자동 회전을 멈출지 여부
 * @param {() => void} interruptFit 중단된 카메라 맞춤을 무효화하는 동작
 * @returns {object | undefined} 예제 소유 카메라 설정과 정리 동작
 */
// @example-code:start viewer.camera
function configureMapControl(app, isBusy, interruptFit){
    const controls = app.getMapControl?.(), camera = app.getCamera?.();
    if(!controls?.target || !camera) return;
    const factor = controls.getFactor();
    const saved = {near: camera.near, far: camera.far, maxDistance: factor.maxDistance,
        autoRotate: controls.autoRotate, autoRotateSpeed: factor.autoRotateSpeed, moveType: factor.moveType};
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
    const updateKey = 'viewer-camera-' + crypto.randomUUID();
    // 시설물 상세 편집 및 지도 컨트롤 설정 예제의 이동·회전 감도를 적용합니다.
    const presets = {
        map: {},
        indoor: {rotateSpeed: 0.5, rotateAnchorRange: 0.2, rotateAnchorMinDistance: 0.1, zoomSpeed: 0.1,
            keyPanSpeed: 2, panSpeed: 0.07, panAnchorMinDistance: 12, panAnchorMaxDistance: 12, panMoveAmountLimit: 0.5,
            interZoomSpeed: 2, panInertiaFactor: 0.25, panInertiaDamping: 10, panInertiaMaxSpeed: 400,
            rotateInertiaFactor: 0.25, rotateInertiaDamping: 13, rotateInertiaMaxSpeed: 400},
        firstPerson: {interMoveSpeed: 6, interRotationSpeed: 1, interZoomSpeed: 2, keyPanSpeed: 2,
            panInertiaFactor: 0.18, panInertiaDamping: 12, panInertiaMaxSpeed: 300,
            rotateInertiaFactor: 0.16, rotateInertiaDamping: 14, rotateInertiaMaxSpeed: 300}
    };
    const presetKeys = new Set(['moveType', 'rotationType', 'zoomType', ...Object.keys(presets.indoor), ...Object.keys(presets.firstPerson)]);
    const presetDefaults = new Map(Array.from(presetKeys, key => [key, Object.getOwnPropertyDescriptor(factor, key)]));
    let preset = 'map', presetChanged = false, zoomChanged = false;
    let enabled = !reducedMotion, focused = false, interacting = false, disposed = false, ownedFlight;
    let lastInput = performance.now(), activeMouseButton;
    let wasKeyboardMoving = false, zoomButtonPressed = false;

    /** @returns {void} 사용자 입력 뒤 유휴 회전을 다시 기다립니다. */
    function resetIdle(){
        controls.autoRotate = false;
        lastInput = performance.now();
        app.setUpdateDate();
    }
    /** @param {Iterable<string>} [keys] 복원할 설정 @returns {void} 프리셋이 관리하는 설정만 복원합니다. */
    function restorePresetFactors(keys = presetDefaults.keys()){
        for(const key of keys){
            const descriptor = presetDefaults.get(key);
            if(descriptor) Object.defineProperty(factor, key, descriptor);
            else delete factor[key];
        }
    }

    /** @param {'map'|'indoor'|'firstPerson'} name 적용할 프리셋 @returns {void} 현재 카메라로 새 조작 방식을 적용합니다. */
    function setPreset(name){
        if(disposed || preset === name || !Object.hasOwn(presets, name)) return;
        const {FIX_ANCHOR, FIRST_PERSON} = GeOnDT.constant.CONTROL_TYPE;
        restorePresetFactors();
        controls.setControlType(name === 'firstPerson' ? FIRST_PERSON : FIX_ANCHOR);
        Object.assign(factor, presets[name]);
        preset = name;
        presetChanged = true;
        resetIdle();
    }

    const zoomKey = () => preset === 'firstPerson' ? 'interZoomSpeed' : 'zoomSpeed';
    /** @param {MouseEvent} event 종료된 마우스 입력 */
    function releaseMouse(event){
        if(event.button === activeMouseButton) end();
    }

    /** @param {{event?: {type: string, button?: number}}} input SDK 조작 시작 이벤트 */
    function start({event}){
        if(event?.type === 'mousedown' && typeof event.button === 'number'){
            activeMouseButton = event.button;
            // SDK가 end를 보내지 않는 클릭도 같은 버튼을 떼면 종료합니다.
            window.addEventListener('mouseup', releaseMouse);
        }
        interacting = true;
        resetIdle();
    }

    function end(){
        activeMouseButton = undefined;
        window.removeEventListener('mouseup', releaseMouse);
        interacting = false;
        resetIdle();
    }
    const stop = () => {if(ownedFlight){ownedFlight = undefined; interruptFit();} resetIdle();};

    /** @param {KeyboardEvent} event SDK가 카메라에 적용하기 전의 키 입력 */
    function pauseOnNavigationKey(event){
        if(preset === 'firstPerson' || !controls.enabled || !controls.enableKeys || app.getMode?.() === 7 ||
            event.ctrlKey || event.metaKey || event.altKey) return;
        const target = /** @type {HTMLElement | null} */ (event.target);
        if(target?.isContentEditable || target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="slider"], .ui-slider-handle, .form-control')) return;
        const action = controls.getKeyBindings?.()[event.code];
        const firstPersonKey = factor.firstPersonModeKey || controls.keys?.SHIFT;
        if(!action || action === 'none' || (firstPersonKey && event.keyCode === firstPersonKey)) return;
        if(action.startsWith('pan') ? !controls.enablePan : !controls.enableRotate) return;
        wasKeyboardMoving = true;
        resetIdle();
    }

    /** @returns {void} SDK가 마지막 이동 키를 해제한 시점부터 대기 시간을 다시 셉니다. */
    function resumeAfterNavigationKey(){
        if(!wasKeyboardMoving || controls.isKeyMoving) return;
        wasKeyboardMoving = false;
        resetIdle();
    }

    /** @returns {void} 예제가 시작한 SDK 이동만 중단합니다. */
    function stopPositioning(){
        const flight = ownedFlight;
        ownedFlight = undefined;
        if(flight && controls.tween === flight) controls.stopFly?.();
    }

    /** @template T @param {() => Promise<T>} move SDK 카메라 이동 요청 @returns {Promise<T>} 이동 결과 */
    async function position(move){
        const previous = controls.tween, result = move(), flight = controls.tween;
        if(flight && flight !== previous) ownedFlight = flight;
        try {return await result;}
        finally {if(ownedFlight === flight) ownedFlight = undefined;}
    }

    /** @returns {void} 유휴 상태에서는 SDK의 자동 회전으로 모델 중심을 바라봅니다. */
    function step(){
        if(!controls.enabled || preset === 'firstPerson' || controls.tween?.isPlaying?.()) {controls.autoRotate = false; return;}
        const now = performance.now();
        const keyboardMoving = controls.isKeyMoving === true;
        if(interacting || zoomButtonPressed || keyboardMoving || wasKeyboardMoving || isBusy()) lastInput = now;
        wasKeyboardMoving = keyboardMoving;
        const idle = now - lastInput - 2000;
        controls.autoRotate = enabled && focused && !document.hidden && idle > 0;
        if(controls.autoRotate){
            factor.autoRotateSpeed = (saved.autoRotateSpeed || 1) * Math.min(1, idle / 1500);
            controls.update(false, false);
            app.drawWork?.(10);
        }
    }

    /** @param {number} near 근거리 절단면 @param {number} far 원거리 절단면 @returns {void} 데이터 범위에 필요한 절단면을 적용합니다. */
    function setClippingPlanes(near, far){
        if(!camera.isPerspectiveCamera || (camera.near === near && camera.far === far)) return;
        camera.near = near;
        camera.far = far;
        camera.updateProjectionMatrix();
    }
    controls.addEventListener('start', start);
    controls.addEventListener('end', end);
    controls.addEventListener('flyend', resetIdle);
    controls.addEventListener('flystop', stop);
    document.addEventListener('visibilitychange', resetIdle);
    document.addEventListener('keydown', pauseOnNavigationKey, true);
    document.addEventListener('keyup', resumeAfterNavigationKey);
    app.setUpdateBefore?.(updateKey, step);
    return {
        controls, position, stopPositioning,
        getAutoRotate: () => enabled && preset !== 'firstPerson',
        setAutoRotate(value){enabled = !!value; resetIdle();},
        setZoomButtonPressed(pressed){zoomButtonPressed = pressed; resetIdle();},
        getPreset: () => preset,
        setPreset,
        getZoomSpeed(){
            const value = factor[zoomKey()];
            return Number.isFinite(value) && value > 0 ? value : 1;
        },
        /** @param {number} value 휠 감도 @returns {void} 현재 조작 방식의 휠 속도를 조정합니다. */
        setZoomSpeed(value){
            if(disposed || !Number.isFinite(value) || value <= 0) return;
            factor[zoomKey()] = value;
            zoomChanged = true;
            resetIdle();
        },
        /** @param {number} x 좌우 회전량(라디안) @param {number} y 상하 회전량(라디안) @returns {void} 축 위젯 이동을 SDK에 전달합니다. */
        rotateView(x, y){
            stopPositioning();
            controls.stopFly?.();
            controls.rotateLeftDegree(-GeOnDT.THREE.MathUtils.radToDeg(x));
            controls.rotateDownDegree(-GeOnDT.THREE.MathUtils.radToDeg(y));
            controls.update(false, false);
        },
        /**
         * @param {number} distance 맞춤 거리
         * @param {number} radius 데이터 반지름
         * @param {boolean} modelCloseup 모델에 근접할 때 절단면을 줄일지 여부
         * @returns {void} 데이터 크기에 맞는 카메라 거리 범위를 적용합니다.
         */
        setZoomRange(distance, radius, modelCloseup){
            factor.maxDistance = Math.max(saved.maxDistance || 0, distance * 4);
            // 지도용 근거리 절단면으로 작은 모델의 앞면이 잘리지 않도록 반지름에 비례해 줄입니다.
            const near = modelCloseup ? Math.min(saved.near, radius * 0.005) : saved.near;
            setClippingPlanes(near, Math.max(saved.far, factor.maxDistance + radius));
        },
        prepareMove(){resetIdle(); stopPositioning();},
        /** @param {{x:number,y:number,z:number}} [center] 맞춤이 끝난 모델 중심 @returns {void} 유휴 회전을 시작할 중심을 기록합니다. */
        focus(center){
            focused = true; resetIdle();
            if(center) controls.target.set(center.x, center.y, center.z);
        },
        clearFocus(){focused = false; factor.maxDistance = saved.maxDistance; setClippingPlanes(saved.near, saved.far); resetIdle();},
        dispose(){
            if(disposed) return;
            disposed = true; stopPositioning();
            app.removeUpdateBefore?.(updateKey);
            controls.removeEventListener('start', start);
            controls.removeEventListener('end', end);
            controls.removeEventListener('flyend', resetIdle);
            controls.removeEventListener('flystop', stop);
            document.removeEventListener('visibilitychange', resetIdle);
            document.removeEventListener('keydown', pauseOnNavigationKey, true);
            document.removeEventListener('keyup', resumeAfterNavigationKey);
            window.removeEventListener('mouseup', releaseMouse);
            if(presetChanged){
                controls.setControlType(saved.moveType);
                restorePresetFactors();
            } else if(zoomChanged) restorePresetFactors(['zoomSpeed']);
            controls.autoRotate = saved.autoRotate;
            factor.autoRotateSpeed = saved.autoRotateSpeed; factor.maxDistance = saved.maxDistance;
            setClippingPlanes(saved.near, saved.far);
        }
    };
}
// @example-code:end viewer.camera

/** 목록과 속성 패널 없이 공통 파일 레이어의 생성·표시·해제를 연결합니다. */
export class HeadlessLayer {
    /**
     * @param {object} sdk 지도 SDK
     * @param {object} app 대상 지도
     * @param {string} label 표시 이름
     * @param {string} id 지도 등록 식별자
     * @param {undefined} appendDom 기존 래퍼와 호환되는 미사용 자리
     * @param {{options?:object}} [info={}] 생성 옵션
     */
    constructor(sdk, app, label, id, appendDom, info = {}){
        this.union3D = sdk;
        this.app = app;
        this.domName = label;
        this.domId = this.name = id;
        this.info = info;
        this.options = info.options || {};
        if(!Array.isArray(this.options) && !this.options.name) this.options.name = id;
        this.layer = null;
        this.isShow = false;
        this.ready = sdk.deferred();
    }

    /**
     * 지도 표시 요청과 늦은 오류를 현재 생성 회차에만 반영합니다.
     * @param {boolean} visible 표시 여부
     * @returns {Promise<void>} SDK 표시 요청의 완료
     * @throws {Error} 지도에 표시 요청을 적용하지 못한 경우
     */
    show(visible){
        const layer = this.layer;
        const requestToken = this._showRequest;
        const version = this._showVersion = (this._showVersion || 0) + 1;
        const current = () => this.layer === layer && this._showVersion === version && this._showRequest === requestToken;
        this.isShow = visible;
        const failed = error => {
            if(!current()) return;
            this.isShow = layer?.getVisible?.() === true;
            this.onVisibilityChanged?.(this.isShow);
            this.onShowError?.(error, true);
        };
        let request;
        try {
            request = this.app.showLayer(this.name, visible);
            if(request === false) throw new Error('지도에 레이어 표시 요청을 적용하지 못했습니다.');
            if(current() && this.isShow === visible) this.onVisibilityChanged?.(visible);
        }catch(error){failed(error); throw error;}
        const showing = Promise.resolve(request).then(() => {}).catch(error => {failed(error); throw error;});
        showing.catch(() => {});
        return showing;
    }

    /**
     * 준비가 끝난 현재 회차의 마지막 표시 요청만 적용합니다.
     * @param {boolean} visible 마지막으로 요청한 표시 여부
     * @param {function(Promise<void>): (void | Promise<void>)} [onApplied] SDK 표시 요청 Promise를 받아 실행할 유형별 처리
     * @param {function():void} [beforeApply] 표시 직전 유형별 처리
     * @returns {Promise<void>} 표시 적용과 후처리의 완료
     */
    showWhenReady(visible, onApplied, beforeApply){
        this.isShow = visible;
        const ready = this.ready;
        const version = this._disposeVersion || 0;
        const request = this._showRequest = {};
        const current = () => this.ready === ready && version === (this._disposeVersion || 0)
            && this._showRequest === request && this.isShow === visible && !!this.layer;
        return Promise.resolve(ready).then(() => {
            if(!current()) return;
            beforeApply?.();
            if(!current()) return;
            // 화면 밖의 SDK LOADED를 기다리지 않아 파일 등록이 멈추지 않게 합니다.
            const showing = HeadlessLayer.prototype.show.call(this, visible);
            if(current()) return onApplied?.(showing);
        });
    }

    /** @returns {object | null} 현재 SDK 레이어 */
    getLayer(){return this.layer;}

    /** @returns {string} 지도 등록 식별자 */
    getName(){return this.name;}

    /**
     * 보정 경계·SDK 경계·모델 메시·명시된 서비스 범위 순으로 월드 영역을 조회합니다.
     * @returns {object | undefined} 유효한 최소·최대 좌표를 가진 영역
     */
    getLayerBounds(){
        if(!this.layer || this.layer.isDisposed?.() || this.layer.isReady?.() === false) return;
        return quickFiles.Placement.getLayerBounds(this);
    }

    /** @returns {void} 현재 SDK 레이어를 제거하고 진행 중인 생성·표시 회차를 끝냅니다. */
    dispose(){
        this._disposeVersion = (this._disposeVersion || 0) + 1;
        this._showVersion = (this._showVersion || 0) + 1;
        this._showRequest = null;
        this.isShow = false;
        this._creating = null;
        const layer = this.layer;
        this.layer = null;
        this.ready = this.union3D.deferred();
        if(layer) this.app.removeLayer(layer);
    }
}

let Runtime, HeightLayer, importAdapters;

/**
 * 공통 생성기를 Viewer 미리보기에 연결하고 URL 고도도 같은 진입점에서 구성합니다.
 * @param {object} sdk GeOnDT SDK
 * @param {object} app 대상 지도
 * @param {object} definition 생성할 로컬 파일 묶음 또는 고도 서비스 정의
 * @param {string} [id] 앱에 등록할 고유 이름
 * @returns {object} 생성·표시·범위 조회·해제를 소유하는 미리보기
 */
function create(sdk, app, definition, id = 'file-preview-' + crypto.randomUUID()){
    const adapters = importAdapters ??= quickFiles.createLayerAdapters(HeadlessLayer);
    HeightLayer ??= adapters.HeightLayer;
    if(definition.serviceUrl) return new HeightLayer(sdk, app, definition.label, id, undefined, {options: definition.options});
    Runtime ??= quickFiles.createRuntime(HeadlessLayer, adapters);
    const preview = new Runtime(sdk, app, definition.label, id, definition);
    // 3DS XML 미리보기도 모델 렌더링 목록에 등록합니다.
    if(definition.type === 'TDS') preview.options.type ??= sdk.UDEF.LAYER_TYPE.MODEL;
    return preview;
}

const previewFactory = {create};
export default previewFactory;


const formatStructureWarning = /^지원하는 (공간 데이터 JSON|타일·모델 XML) 구조를 찾지 못했습니다\.$/;
const missingCompanion = /^(?:필요한 파일이 없습니다: |(?:텍스처|재질 파일|불투명도 마스크) .+ 없어 |(?:메타정보와 같은 폴더 아래의 타일 파일|XML과 함께 사용할 모델 파일|U3G와 함께 사용하는 모델 타일|(?:tilemapresource\.xml|tileset\.json|I3F 진입 JSON|U3G 진입 파일)과 원래의 .*타일 폴더)(?:을|를) (?:함께 )?선택|표시할 도형이 없는 속성 메타정보입니다\.)/;

/**
 * 공통 분석기의 근거를 파일별 확인 항목으로 바꿉니다. 생성 실패와 분석 오류는 별도로 표시합니다.
 * @param {string} message 공통 분석기가 확인한 내용
 * @param {string} path 선택한 파일의 상대 경로
 * @param {boolean} [fatal=false] 생성 전 분석 오류인지 여부
 * @returns {{kind:string,label:string,reason:string,action:string} | undefined} 파일 문제가 확인된 경우의 진단
 */
function fileDiagnostic(message, path, fatal = false){
    const requiredExtension = '지원하지 않는 glTF 필수 확장입니다. ';
    if (message.startsWith(requiredExtension)){
        return {kind: 'unsupported-extension', label: '미지원 필수 확장', reason: message.slice(requiredExtension.length),
            action: '원본 도구에서 해당 확장을 끄거나 기본 glTF 기능으로 변환한 뒤 glTF 2.0 또는 GLB 2로 다시 내보내 주세요.'};
    }
    if (message.startsWith('glTF extensionsRequired 필드')){
        return {kind: 'invalid-structure', label: '파일 구조 오류', reason: message,
            action: 'extensionsRequired 형식을 확인하거나 원본 도구에서 다시 내보내 주세요.'};
    }
    if (message.startsWith('파일 열기 대신 폴더 열기로 z/x/y 구조의 상위 폴더를 선택해주세요.')){
        return {kind: 'input-layout', label: '입력 폴더 확인', reason: message,
            action: '폴더 열기로 원래 z/x/y 폴더의 상위 폴더를 선택해 주세요.'};
    }
    const glbVersion = message.match(/^THREE\.GLTFLoader: Legacy binary file detected\. GLB version: (\d+)\./)?.[1];
    if (glbVersion){
        return {kind: 'unsupported-version', label: '미지원 버전',
            reason: `파일 버전 GLB ${glbVersion} · 뷰어 지원 버전 GLB 2`,
            action: '원본 도구에서 GLB 2로 다시 내보내 주세요.'};
    }
    if (/^(?:지원하지 않는 glTF 버전입니다\.|파일을 분석할 수 없습니다: 지원하지 않는 U3G 메타정보 버전|THREE\.GLTFLoader: Legacy binary file detected|THREE\.FBXLoader: FBX version not supported)/.test(message)){
        return {kind: 'unsupported-version', label: '미지원 버전', reason: message,
            action: '공식 가이드의 버전 조건을 확인하고 지원 버전으로 다시 내보내 주세요.'};
    }
    if (missingCompanion.test(message)){
        return {kind: 'missing-companion', label: '보조 파일 누락', reason: message,
            action: '참조 경로와 파일 이름을 확인하고, 원본 폴더 구조를 유지한 채 관련 파일을 함께 열어 주세요.'};
    }
    const unmatchedStructure = formatStructureWarning.test(message);
    const expectedStructure = /\.(?:geojson|topojson|gltf)$|(?:^|\/)(?:tileset\.json|tilemapresource\.xml)$/i.test(path);
    if (/^(?:현재 SDK의 파일 가져오기 형식으로 지원하지 않습니다\.|A3F는 기본 파일 가져오기를 지원하지 않습니다\.)/.test(message)
        || (unmatchedStructure && !expectedStructure)){
        return {kind: 'unsupported', label: '미지원 형식', reason: message,
            action: '공식 데이터 규격 가이드에서 지원 형식과 변환 방법을 확인해 주세요.'};
    }
    const loaderStructureError = /^(?:(?:DXF 도면|DAE 문서|모델 XML|KML 파일)(?:을|를) 해석할 수 없습니다\.|THREE\.FBXLoader: Unknown format\.|THREE\.GLTFLoader: (?:Unsupported (?:glTF-Binary header|asset)|JSON content not found))/.test(message);
    if (!fatal && !unmatchedStructure && !loaderStructureError) return;
    const genericFailure = message.startsWith('파일을 분석할 수 없습니다: ');
    const knownStructure = /JSON|Unexpected (?:end|token)|\.map is not a function|is not iterable|(?:3DS|U3G) .*?(?:헤더|청크|잘렸|형식 식별자|올바르지)/i.test(message);
    if (genericFailure && !knownStructure){
        return {kind: 'analysis-failed', label: '파일 분석 실패', reason: message,
            action: '원본 파일을 읽을 수 있는지 확인한 뒤 다시 열어 주세요.'};
    }
    return {kind: 'invalid-structure', label: '파일 구조 오류', reason: message,
        action: '표시된 필드나 헤더를 확인하고, 문제가 계속되면 원본 도구에서 다시 내보내 주세요.'};
}

/**
 * 분석 후보가 없는 파일의 진단도 남깁니다. 이 행은 레이어 생성 후보에 포함되지 않습니다.
 * @param {object} result 공통 파일 분석 결과
 * @returns {Array<object>} 생성 후보와 별개로 표시할 진단 행
 */
function analysisOnlyFiles(result){
    const itemPaths = new Set(result.items.map(item => item.path));
    const rows = new Map();
    for(const warning of result.warnings){
        const split = warning.indexOf(': ');
        if(split < 0) continue;
        const path = warning.slice(0, split), message = warning.slice(split + 2);
        if(itemPaths.has(path) || /^(?:텍스처|재질 파일|불투명도 마스크) /.test(message)) continue;
        if(!rows.has(path)) rows.set(path, {path, diagnostics: []});
        rows.get(path).diagnostics.push(fileDiagnostic(message, path) || fileWarning(message));
    }
    return [...rows.values()];
}

function fileWarning(reason){
    return {kind: 'file-warning', label: '파일 확인 필요', reason,
        action: '안내에 표시된 경로나 입력 구성을 확인해 주세요.'};
}

function itemDiagnostics(item){
    const errors = item.error ? item.error.split('\n') : [];
    const diagnostics = errors.map(message => ({...fileDiagnostic(message, item.path, true), severity: 'error'}));
    if(item.creationError && !errors.includes(item.creationError)){
        const waiting = item.creationStatus === 'waiting';
        const diagnostic = fileDiagnostic(item.creationError, item.path) || {
            kind: waiting ? 'input-layout' : 'preview-failed', label: waiting ? '입력 필요' : '미리보기 실패',
            reason: item.creationError, action: waiting ? '불러오기 설정에서 필요한 값을 입력해 주세요.'
                : '원본 파일과 참조 경로를 확인한 뒤 미리보기를 다시 만들어 주세요.'
        };
        diagnostics.push({...diagnostic, severity: waiting ? 'warning' : 'error'});
    }
    for(const message of item.warnings || []){
        const diagnostic = fileDiagnostic(message, item.path) || fileWarning(message);
        diagnostics.push({...diagnostic, severity: 'warning'});
    }
    return diagnostics;
}

/**
 * 현재 화면과 같은 공통 생성 호출을 파일 객체를 받는 재사용 가능한 함수로 보여줍니다.
 * @param {object} item 분석 항목
 * @param {object} input 화면의 생성 설정
 * @returns {string} 세션마다 바뀌는 Blob 주소를 포함하지 않는 실행 예시
 */
function createPreviewCode(item, input = {}){
    if(!item) return '// 파일을 열어 현재 설정의 생성 코드를 확인하세요.';
    const options = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined && value !== ''));
    const cappedPbf = item.kind === 'pbf' && options.maxLevel !== undefined;
    const builder = cappedPbf ? 'buildPreviewDefinition' : 'files.Definition.build';
    const limit = cappedPbf ? '        limitPbfPreview(preview.layer, definition);\n' : '';
    return `// selectedFiles: [{path: '폴더/파일명', file: File}, ...]\n// 3DViewer.main.js 내부의 공통 생성기를 사용합니다.\nasync function createLocalPreview(context, selectedFiles, directories = []) {\n    const app = context.app;\n    const files = quickFiles;\n    const result = await files.Analysis.analyze(selectedFiles, {directories, allowMissingTextures: true});\n    const item = result.items.find(item => item.path === ${JSON.stringify(item.path)});\n    if (!item || item.error) throw new Error(item?.error || '진입 파일을 찾을 수 없습니다.');\n    const definition = ${builder}(item, ${JSON.stringify(options, null, 4).replace(/\n/g, '\n    ')}, {\n        app, files: selectedFiles, directories\n    });\n    const preview = previewFactory.create(GeOnDT, app, definition);\n    try {\n        await preview.create();\n${limit}        await preview.show(true);\n        await files.Placement.fit(app, [preview]);\n        return preview;\n    } catch (error) {\n        preview.dispose();\n        throw error;\n    }\n}\n\n// 사용을 마치면 preview.dispose()로 레이어·진행 요청·로컬 자원을 해제합니다.`;
}

const WORLD_SPAN = 40075016.68557849, MAX_LEVEL = 19, OVERVIEW_WIDTH_IN_TILES = 4, MAX_PREVIEW_TILES = 64;
const MIN_VERTICAL_SCALE = 1, MAX_VERTICAL_SCALE = 100;
const TILE_BOUNDARY_EPSILON = 1e-10;
const COLORS = [0x245b92, 0x5ba68a, 0xd8c78e, 0xf0eee6];

/**
 * 파일 경로의 타일 번호와 SDK 월드 타일 번호 사이에서 같은 축 반전을 적용합니다.
 * @param {number} index 타일 인덱스
 * @param {number} level 타일 레벨
 * @param {boolean} reverse 원점 반전 여부
 * @returns {number} 변환된 인덱스
 */
function tileIndex(index, level, reverse){return reverse ? 2 ** level - 1 - index : index;}

/**
 * 선택 폴더의 단계 이름만 한 번 확인하고 원본 파일 목록은 복제하지 않습니다.
 * @param {object} wrapper 고도 레이어와 파일 선택 정보
 * @param {AbortSignal} signal 취소 신호
 * @returns {Promise<object>} 가용 단계와 정렬한 원본 타일 주소
 */
async function readCatalog(wrapper, signal){
    const source = wrapper.definition?.quickSource, layer = wrapper.layer;
    const prefix = source?.entryPath?.replace(/[^/]*$/, '') || '';
    const directory = source?.directories?.find(entry => entry.path + '/' === prefix)?.handle;
    const levels = new Set(), tileKeys = new Map();
    if(directory){
        for await(const [name, entry] of directory.entries()){
            signal.throwIfAborted();
            if(entry.kind === 'directory' && /^\d+$/.test(name) && Number(name) <= MAX_LEVEL) levels.add(Number(name));
        }
    }else if(source){
        for(const entry of source.files){
            if(!entry.path.startsWith(prefix)) continue;
            const match = /^(\d+)\/(\d+)\/(\d+)\.umf(?:\.gz)?$/i.exec(entry.path.slice(prefix.length));
            if(!match) continue;
            const [level, x, y] = match.slice(1).map(Number), count = 2 ** level;
            if(level > MAX_LEVEL || x >= count || y >= count) continue;
            levels.add(level);
            if(!tileKeys.has(level)) tileKeys.set(level, []);
            tileKeys.get(level).push(y * count + x);
        }
    }
    const min = Math.max(0, layer._minlevel || 0);
    const max = Math.min(MAX_LEVEL, layer._realmaxlevel ?? layer._maxlevel ?? MAX_LEVEL);
    if(!levels.size) for(let level = min; level <= max; level++) levels.add(level);
    // 경로·파일 참조 대신 정렬한 숫자 주소만 남겨 확대할 때 전체 목록을 다시 순회하지 않습니다.
    for(const [level, keys] of tileKeys) tileKeys.set(level, Float64Array.from(keys).sort());
    return {levels: Array.from(levels).filter(level => level >= min && level <= max), tileKeys};
}

/**
 * 정렬한 원본 주소 목록에 현재 화면의 타일이 존재하는지 이진 검색합니다.
 * @param {Float64Array} keys 정렬한 숫자 주소
 * @param {number} key 확인할 주소
 * @returns {boolean} 해당 원본 타일의 존재 여부
 */
function hasTile(keys, key){
    let left = 0, right = keys.length - 1;
    while(left <= right){
        const middle = (left + right) >>> 1, value = keys[middle];
        if(value === key) return true;
        if(value < key) left = middle + 1; else right = middle - 1;
    }
    return false;
}

/**
 * 현재 영역에서 필요한 원본 타일을 한 단계·최대 64개까지 선택합니다.
 * @param {object} layer 원본 고도 레이어
 * @param {object} catalog 한 번 읽은 가용 단계
 * @param {object} bounds EPSG:3857 조회 영역
 * @param {boolean} overview 최초 전체 보기 여부
 * @returns {{level:number,tiles:Array<{x:number,y:number}>}} SDK 월드 인덱스 기준 타일
 */
function selectTiles(layer, catalog, bounds, overview){
    const span = Math.max(bounds.max.x - bounds.min.x, bounds.max.y - bounds.min.y);
    const preferred = Math.max(0, Math.min(MAX_LEVEL, Math.floor(Math.log2(WORLD_SPAN * OVERVIEW_WIDTH_IN_TILES / span))));
    const candidates = catalog.levels.slice().sort((a, b) => Math.abs(preferred - a) - Math.abs(preferred - b) || a - b);
    for(const level of candidates){
        const count = 2 ** level, size = WORLD_SPAN / count;
        const keys = catalog.tileKeys.get(level);
        if(overview && keys?.length <= MAX_PREVIEW_TILES){
            const tiles = Array.from(new Set(keys), key => ({x: tileIndex(key % count, level, layer._reverseX),
                y: tileIndex(Math.floor(key / count), level, layer._reverseY)}));
            return {level, tiles};
        }
        const first = value => Math.max(0, Math.floor((value + WORLD_SPAN / 2) / size + TILE_BOUNDARY_EPSILON));
        const last = value => Math.min(count - 1, Math.ceil((value + WORLD_SPAN / 2) / size - TILE_BOUNDARY_EPSILON) - 1);
        const x0 = first(bounds.min.x), x1 = last(bounds.max.x), y0 = first(bounds.min.y), y1 = last(bounds.max.y);
        if((x1 - x0 + 1) * (y1 - y0 + 1) > MAX_PREVIEW_TILES) continue;
        const tiles = [];
        for(let y = y0; y <= y1; y++) for(let x = x0; x <= x1; x++){
            const fileKey = tileIndex(y, level, layer._reverseY) * count + tileIndex(x, level, layer._reverseX);
            if(!keys || hasTile(keys, fileKey)) tiles.push({x, y});
        }
        if(tiles.length) return {level, tiles};
    }
    throw new Error('현재 영역을 열 수 있는 고도 타일 단계가 없습니다. 필요한 원본 타일을 메타정보와 함께 선택해주세요.');
}

/**
 * UMF 격자의 원본 행·열을 유지하고 결측 정점에 닿는 삼각형을 생략합니다.
 * @param {object} sdk SDK
 * @param {object} layer 원본 고도 레이어
 * @param {object} tile 타일 인덱스와 레벨
 * @param {object} payload SDK가 압축과 버전을 해석한 타일
 * @returns {object} 위치·표고 배열, 인덱스와 타일 통계
 */
function readGrid(sdk, layer, tile, payload){
    const {header, data} = payload;
    const width = header?.width ?? layer._width, height = header?.height ?? layer._height;
    if(!(width >= 2 && height >= 2 && width * height === data.length)) throw new Error('UMF 격자 크기와 표본 수가 맞지 않습니다.');
    const scale = header?.scale ?? layer._dataScale ?? 1, offset = header?.offset ?? layer._dataOffset ?? 0;
    const [west, south, east, north] = sdk.UMathEngine.TileBounds(tile.x, tile.y, tile.level);
    const centerX = (west + east) / 2, centerY = (south + north) / 2;
    const positions = new Float32Array(data.length * 3), values = new Float32Array(data.length), indices = [];
    let min = Infinity, max = -Infinity, missing = 0;
    for(let i = 0; i < data.length; i++){
        const raw = data[i], z = raw * scale + offset;
        const valid = raw !== header?.noData && Number.isFinite(z) && z !== sdk.UDEF.TERRAIN_NO_DATA && z !== sdk.UDEF.INVALID;
        values[i] = valid ? z : NaN;
        if(valid){min = Math.min(min, z); max = Math.max(max, z);} else missing++;
        positions[i * 3] = west - centerX + (i % width) * (east - west) / (width - 1);
        positions[i * 3 + 1] = north - centerY - Math.floor(i / width) * (north - south) / (height - 1);
    }
    for(let i = 0; i < data.length; i++) positions[i * 3 + 2] = Number.isFinite(values[i]) ? values[i] : min;
    for(let row = 0; row < height - 1; row++) for(let col = 0; col < width - 1; col++){
        const a = row * width + col, b = a + 1, c = a + width, d = c + 1;
        if(Number.isFinite(values[a]) && Number.isFinite(values[c]) && Number.isFinite(values[b])) indices.push(a, c, b);
        if(Number.isFinite(values[b]) && Number.isFinite(values[c]) && Number.isFinite(values[d])) indices.push(b, c, d);
    }
    return {tile, centerX, centerY, width, height, positions, values, indices, min, max, missing};
}

/**
 * 원본 UMF 타일마다 독립 메시를 생성해 같은 표고에는 동일한 색을 입힙니다.
 * @param {object} sdk 현재 SDK
 * @param {object} app 대상 앱
 * @param {object} wrapper 고도 조회 레이어
 * @param {AbortSignal} signal 생성 취소 신호
 * @param {(state:object) => void} [onProgress] 최초 타일 준비 진행 알림
 * @returns {Promise<object>} 표시·표고 조회·해제를 소유한 미리보기
 * @throws {Error} 유효한 범위나 표시할 지형 삼각형이 없는 경우
 */
async function createHeightPreview(sdk, app, wrapper, signal, onProgress){
    signal.throwIfAborted();
    const THREE = sdk.THREE, bounds = wrapper.getLayerBounds(), layer = wrapper.layer;
    if(!bounds || !['x', 'y'].every(axis => Number.isFinite(bounds.min[axis]) && Number.isFinite(bounds.max[axis]) && bounds.max[axis] > bounds.min[axis])) throw new Error('고도 데이터의 유효한 영역을 확인할 수 없습니다.');
    const catalog = await readCatalog(wrapper, signal);
    const palette = COLORS.map(value => new THREE.Color(value)), color = new THREE.Color();
    const root = new THREE.Group(); root.name = wrapper.domName || '고도 타일';
    const material = new THREE.MeshPhongMaterial({name: '고도 그라데이션', vertexColors: true, side: THREE.DoubleSide});
    const raycaster = new THREE.Raycaster(), listeners = new Set(), info = {};
    let entries = new Map(), meshes = [], pending, signature = '', paletteRange;
    let disposed = false, loading = false, completed = 0, total = 0, error = '', revision = 0;

    /** @returns {object} 원본 통계와 현재 표시 준비 상태의 독립 스냅샷 */
    function getState(){return {...info, loading, completed, total, error, revision, verticalScale: root.scale.z};}
    /** @returns {void} 현재 표시 회차의 진행 상태만 구독자에게 전달합니다. */
    function notify(){if(!disposed){const state = getState(); for(const listener of listeners) listener(state);}}
    /**
     * SDK의 공유 타일 요청을 유지하면서 이 표시 회차의 대기는 즉시 취소합니다.
     * @param {Promise<object>} request 공유 원본 조회
     * @param {AbortSignal} currentSignal 표시 회차의 취소 신호
     * @returns {Promise<object>} 현재 회차가 기다린 원본 타일
     */
    function awaitPayload(request, currentSignal){
        currentSignal.throwIfAborted();
        return new Promise((resolve, reject) => {
            const abort = () => reject(currentSignal.reason);
            currentSignal.addEventListener('abort', abort, {once: true});
            request.then(resolve, reject).finally(() => currentSignal.removeEventListener('abort', abort));
        });
    }
    /**
     * 새 타일이 주 화면에 그려진 뒤 두 렌더를 확인해 표시 완료를 알립니다.
     * @param {AbortSignal} currentSignal 표시 회차의 취소 신호
     * @returns {Promise<void>} 실제 주 화면 반영 완료
     */
    function waitRendered(currentSignal){
        if(!app.setRenderAfter || !app.removeRenderAfter) return Promise.resolve();
        currentSignal.throwIfAborted();
        return new Promise((resolve, reject) => {
            const key = 'height-preview-' + root.uuid;
            let frames = 0;
            const finish = reason => {
                app.removeRenderAfter(key); currentSignal.removeEventListener('abort', abort);
                if(reason) reject(reason); else resolve();
            };
            const abort = () => finish(currentSignal.reason);
            app.setRenderAfter(key, (_renderer, _scene, camera) => {
                if(camera !== app.getCamera()) return;
                if(++frames === 2) finish(); else app.setUpdateDate();
            });
            currentSignal.addEventListener('abort', abort, {once: true});
            app.setUpdateDate();
        });
    }
    /**
     * 원본 위치·표고는 그대로 두고 고도별 색상을 가진 타일 메시를 만듭니다.
     * @param {object} grid 원본 표본에서 복원한 격자
     * @returns {object} 표시할 Three 메시
     */
    function makeMesh(grid){
        const colors = new Float32Array(grid.positions.length), [min, max] = paletteRange;
        for(let i = 0; i < grid.values.length; i++){
            const height = grid.values[i];
            if(!Number.isFinite(height)) continue;
            const ratio = max === min ? 0.5 : Math.max(0, Math.min(1, (height - min) / (max - min)));
            const t = ratio * (palette.length - 1), stop = Math.min(palette.length - 2, Math.floor(t));
            color.copy(palette[stop]).lerp(palette[stop + 1], t - stop).toArray(colors, i * 3);
        }
        const geometry = new THREE.BufferGeometry(), mesh = new THREE.Mesh(geometry, material);
        geometry.setAttribute('position', new THREE.BufferAttribute(grid.positions, 3));
        geometry.setAttribute('height', new THREE.BufferAttribute(grid.values, 1));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setIndex(grid.indices); geometry.computeVertexNormals();
        const x = tileIndex(grid.tile.x, grid.tile.level, layer._reverseX), y = tileIndex(grid.tile.y, grid.tile.level, layer._reverseY);
        mesh.name = grid.tile.level + '/' + x + '/' + y + '.umf' + (layer._compress ? '.gz' : '');
        mesh.position.set(grid.centerX, grid.centerY, 0);
        return mesh;
    }
    /**
     * 현재 영역의 필요한 타일만 준비하고 이전 화면을 새 타일 집합으로 한 번에 바꿉니다.
     * @param {object} [viewBounds] EPSG:3857 화면 영역, 생략하면 전체 개요
     * @param {AbortSignal} [externalSignal] 호출자의 취소 신호
     * @returns {Promise<boolean>} 새 타일을 반영했으면 true, 같은 영역·취소는 false
     * @throws {Error} 원본 조회 실패, 유효한 타일 없음 또는 외부 취소
     */
    async function refresh(viewBounds, externalSignal){
        if(disposed || !root.visible) return Promise.resolve(false);
        externalSignal?.throwIfAborted();
        const requested = viewBounds || bounds;
        const area = {min: {x: Math.max(bounds.min.x, requested.min.x), y: Math.max(bounds.min.y, requested.min.y)},
            max: {x: Math.min(bounds.max.x, requested.max.x), y: Math.min(bounds.max.y, requested.max.y)}};
        if(!['x', 'y'].every(axis => Number.isFinite(area.min[axis]) && Number.isFinite(area.max[axis]) && area.max[axis] > area.min[axis])) return Promise.resolve(false);
        const selection = selectTiles(layer, catalog, area, !viewBounds);
        const {level, tiles} = selection;
        const keyOf = tile => level + '/' + tile.x + '/' + tile.y;
        const nextSignature = tiles.map(keyOf).sort().join(',');
        if(pending && pending.signature !== nextSignature) cancel();
        if(signature === nextSignature) return Promise.resolve(false);
        if(pending?.signature === nextSignature) return pending.promise;
        const controller = new AbortController(), currentSignal = controller.signal;
        const request = {controller, signature: nextSignature, promise: undefined};
        pending = request;
        const abort = () => controller.abort(externalSignal.reason);
        externalSignal?.addEventListener('abort', abort, {once: true});
        loading = true; completed = 0; total = tiles.length; error = ''; notify();
        request.promise = (async () => {
            const next = new Map(), staged = [], previous = meshes;
            let attached = false;
            let missingTiles = 0, emptyTiles = 0, missing = 0, samples = 0, firstError;
            try {
                for(const tile of tiles){
                    currentSignal.throwIfAborted();
                    const key = keyOf(tile);
                    let entry = entries.get(key);
                    if(!entry){
                        let payload;
                        try {payload = await awaitPayload(Promise.resolve(layer._getHeightTilePayload(tile.x, tile.y, level)), currentSignal);}
                        catch(reason){currentSignal.throwIfAborted(); firstError ??= reason; missingTiles++;}
                        currentSignal.throwIfAborted();
                        if(payload) entry = {grid: readGrid(sdk, layer, {...tile, level}, payload), mesh: undefined};
                    }
                    if(entry){
                        const grid = entry.grid;
                        missing += grid.missing; samples += grid.values.length;
                        if(grid.indices.length) next.set(key, entry); else emptyTiles++;
                    }
                    completed++; notify();
                }
                currentSignal.throwIfAborted();
                if(!next.size || (entries.size && missingTiles)) throw firstError || new Error('현재 영역에 표시할 원본 고도 타일 형상이 없습니다.');
                const grids = Array.from(next.values(), entry => entry.grid);
                const min = Math.min(...grids.map(grid => grid.min)), max = Math.max(...grids.map(grid => grid.max));
                paletteRange ||= [min, max];
                for(const entry of next.values()) if(!entry.mesh){entry.mesh = makeMesh(entry.grid); staged.push(entry.mesh);}
                currentSignal.throwIfAborted();
                root.clear();
                root.add(...Array.from(next.values(), entry => entry.mesh)); root.updateWorldMatrix(true, true); attached = true;
                await waitRendered(currentSignal);
                currentSignal.throwIfAborted();
                for(const [key, entry] of entries) if(!next.has(key)) entry.mesh.geometry.dispose();
                entries = next; meshes = Array.from(entries.values(), entry => entry.mesh);
                signature = nextSignature; revision++;
                Object.assign(info, {min, max, level, samples, missing, tiles: meshes.length, missingTiles, emptyTiles,
                    width: grids[0].width, height: grids[0].height});
                app.setUpdateDate?.();
                return true;
            }catch(reason){
                const attachedMeshes = new Set(Array.from(next.values(), entry => entry.mesh));
                if(attached && !disposed && root.children.length === attachedMeshes.size
                    && root.children.every(mesh => attachedMeshes.has(mesh))){
                    root.clear(); root.add(...previous); root.updateWorldMatrix(true, true); app.setUpdateDate?.();
                    notify();
                }
                for(const mesh of staged) if(!meshes.includes(mesh)) mesh.geometry.dispose();
                if(externalSignal?.aborted) throw externalSignal.reason;
                if(currentSignal.aborted) return false;
                error = reason instanceof Error ? reason.message : String(reason);
                throw reason;
            }finally {
                externalSignal?.removeEventListener('abort', abort);
                if(pending === request){pending = undefined; loading = false; notify();}
            }
        })();
        return request.promise;
    }
    /**
     * 원본 Geometry와 height 속성을 바꾸지 않고 표시 높이만 조절합니다.
     * @param {number} value 1~100 사이의 표시 배율
     * @throws {RangeError} 배율이 유한한 허용 범위의 숫자가 아닌 경우
     */
    function setVerticalScale(value){
        if(!Number.isFinite(value) || value < MIN_VERTICAL_SCALE || value > MAX_VERTICAL_SCALE) throw new RangeError('높이 배율은 1~100 사이의 숫자여야 합니다.');
        if(disposed || root.scale.z === value) return;
        root.scale.z = value; root.updateWorldMatrix(true, true); revision++; app.setUpdateDate?.(); notify();
    }
    /** @returns {void} 기존 화면을 유지하고 현재 상세 타일 준비만 취소합니다. */
    function cancel(){
        if(!pending) return;
        const request = pending; pending = undefined; loading = false; error = '';
        request.controller.abort(); notify();
    }
    /** @returns {void} 생성한 기하와 공유 재질만 해제합니다. */
    function dispose(){
        if(disposed) return;
        disposed = true; cancel(); root.removeFromParent();
        for(const mesh of meshes) mesh.geometry.dispose();
        meshes = []; entries.clear(); root.clear(); material.dispose(); listeners.clear();
        catalog.tileKeys.clear(); catalog.levels.length = 0;
    }
    /**
     * 가리킨 원본 타일 삼각형의 세 정점 표고를 보간합니다.
     * @param {{x:number,y:number}} ndc 화면 정규 좌표
     * @param {object} camera 뷰어 카메라
     * @returns {number | null} 미터 단위 표고 또는 교차점이 없으면 null
     */
    function heightAt(ndc, camera){
        if(disposed || !root.visible || !camera) return null;
        camera.updateWorldMatrix(true, false); root.updateWorldMatrix(true, true);
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.intersectObjects(root.children.filter(mesh => mesh.visible && mesh.material.visible), false)[0];
        if(!hit) return null;
        const {a, b, c} = hit.face, values = hit.object.geometry.attributes.height;
        const h = values.getX(a);
        return h + (values.getX(b) - h) * hit.barycoord.y + (values.getX(c) - h) * hit.barycoord.z;
    }
    if(onProgress) listeners.add(onProgress);
    try {app.getExternalScene().add(root); await refresh(undefined, signal); root.updateWorldMatrix(true, true);}
    catch(reason){dispose(); throw reason;}
    finally {listeners.delete(onProgress);}
    return {root, wrapper: {layer: {_object: root, isDisposed: () => disposed}, definition: wrapper.definition}, info,
        refresh, getState, setVerticalScale, heightAt, cancel,
        /** @param {(state:object) => void} listener 표시 상태 구독자 @returns {() => boolean} 구독 해제 */
        subscribe(listener){listeners.add(listener); return () => listeners.delete(listener);},
        show(visible){root.visible = visible; if(!visible) cancel();}, dispose};
}

export const heightPreview = {create: createHeightPreview};
