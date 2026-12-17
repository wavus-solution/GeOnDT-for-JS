const MAP_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap',
    'bumpMap', 'displacementMap', 'lightMap', 'envMap', 'specularMap', 'clearcoatMap', 'clearcoatNormalMap',
    'clearcoatRoughnessMap', 'transmissionMap', 'thicknessMap', 'sheenColorMap', 'sheenRoughnessMap'];
const ANIMATION_NOTICE_INTERVAL = 100;
const SELECTION_PULSE_COUNT = 3, SELECTION_PULSES_PER_SECOND = 1;
const SELECTION_WIDTH_SCALE = .2;
const SOLID_COLOR = 0xb6c8d3, WIREFRAME_COLOR = 0x36596e;
const playbackOwners = new WeakMap();

/**
 * 실제 레이어의 형상·재질·클립을 검사하고 이 미리보기의 변경만 소유합니다.
 * @param {object} sdk GeOnDT SDK
 * @param {object} app 대상 지도
 * @param {object} wrapper 생성이 완료된 공통 파일 레이어
 * @param {object} [definition=wrapper.definition] 원본 파일과 생성 방식
 * @returns {object} 조회·선택·표시·재질·애니메이션 제어와 정리 API
 */
function create(sdk, app, wrapper, definition = wrapper.definition){
    const THREE = sdk.THREE;
    let native = wrapper.layer;
    let root = native?._object || native?.getGroup?.() || native?.getScene?.();
    let disposed = false, selectedMeshId = '', selectedMaterialId = '', selectedTextureKey = '';
    let nodes = [], meshes = [], pickableObjects = [], materials = new Map(), materialMeshCounts = new Map(), clips = new Map();
    let sceneFacts, sceneSummary;
    const geometryBounds = new WeakMap();
    const originalVisibility = new Map(), originalMaterials = new Map(), clones = new Map(), cloneSources = new Map();
    const meshMaterialsOwned = new Map();
    const frameOriginals = new Map(), viewClones = new Map(), usedSources = new Set();
    let viewArrays = new WeakMap();
    let shadingMode = 'realistic';
    const previews = new Map(), listeners = new Set(), transforms = new Map(), mixerOwners = new Map();
    const updateKey = 'file-inspector-' + crypto.randomUUID();
    const geometryInspector = createGeometryInspector(THREE, redraw, objectMaterials, drawPulse);
    let barrier, highlightedObjects = [], highlightTimer;
    const selectionOverlays = [];
    let action, animation, updating = false, playing = false, paused = false, speed = 1, loop = true;
    let selectedAnimationId = '', lastTick, lastNotice = -Infinity, animationReason = '';

    /** @returns {boolean} 현재 생성 결과를 계속 검사할 수 있는지 여부 */
    function available(){return !disposed && wrapper.layer === native && native?.isDisposed?.() !== true;}
    /** @returns {void} 폐기된 검사기의 늦은 조작을 차단합니다. */
    function assertActive(){if(!available()) throw new DOMException('검사할 미리보기가 해제되거나 교체되었습니다.', 'AbortError');}
    /** @param {object} object 장면 객체 @returns {string} 객체 식별자 */
    function objectId(object){return object.uuid || String(object.id);}
    /** @param {object} material 재질 @returns {object} 검사 전의 원본 재질 */
    function sourceMaterial(material){return cloneSources.get(material) || material;}
    /** @param {object} material 재질 @returns {string} 복제 전후에 유지하는 식별자 */
    function materialId(material){return objectId(sourceMaterial(material));}
    /** @returns {void} 지도에 변경된 장면의 갱신을 요청합니다. */
    function redraw(){app.setUpdateDate?.();}
    /** @returns {void} 파동의 진행과 마지막 표시가 유휴 그리기 주기를 기다리지 않게 합니다. */
    function drawPulse(){
        if(typeof app.drawWork === 'function') app.drawWork(2);
        else redraw();
    }
    /** @param {object} object 메시 @returns {object | Array<object>} 화면 표현 사본 대신 실제 편집 대상 재질 */
    function objectMaterials(object){return frameOriginals.get(object) || object.material;}
    /** @param {object} object 메시 @param {object | Array<object>} value 실제 편집 재질 @returns {void} 화면 사본과 분리하여 재질 연결을 갱신합니다. */
    function assignMaterials(object, value){
        frameOriginals.delete(object);
        object.material = value;
    }
    /** @param {object} source 실제 재질 @returns {object} 원본을 변경하지 않는 현재 보기 방식의 사본 */
    function viewMaterial(source){
        if(!source) return source;
        let material = viewClones.get(source);
        if(usedSources.has(source)) return material;
        usedSources.add(source);
        if(!material){
            material = shadingMode === 'normals' ? new THREE.MeshNormalMaterial() : shadingMode === 'wireframe' ? new THREE.MeshBasicMaterial({color: WIREFRAME_COLOR}) : new THREE.MeshPhongMaterial({color: SOLID_COLOR});
            viewClones.set(source, material);
        }
        const transparent = source.transparent === true, wireframe = shadingMode === 'wireframe' || source.wireframe === true;
        if(material.transparent !== transparent || material.side !== source.side || material.wireframe !== wireframe || material.flatShading !== (source.flatShading === true)) material.needsUpdate = true;
        Object.assign(material, {visible: source.visible, opacity: source.opacity, transparent, side: source.side, wireframe, flatShading: source.flatShading === true, depthTest: source.depthTest, depthWrite: source.depthWrite});
        return material;
    }
    /** @returns {void} 타일 로더가 다음 텍스처와 LOD를 실제 재질에 반영하도록 그리기 직후 원복합니다. */
    function restoreFrame(){
        for(const [object, source] of frameOriginals){
            if(object.material === (Array.isArray(source) ? viewArrays.get(source) : viewClones.get(source))) object.material = source;
        }
        frameOriginals.clear();
    }
    /** @param {object} object 현재 그릴 장면 노드 @returns {void} 메시와 하위 노드에 보기 재질을 빌려줍니다. */
    function shadeSubtree(object){
        if(!object.visible || inspectorHelper(object)) return;
        const source = object.material;
        if(object.isMesh && object.geometry && source){
            frameOriginals.set(object, source);
            if(Array.isArray(source)){
                let slots = viewArrays.get(source);
                if(!slots){slots = []; viewArrays.set(source, slots);}
                slots.length = source.length;
                for(let i = 0; i < slots.length; i++) slots[i] = viewMaterial(source[i]);
                object.material = slots;
            }else object.material = viewMaterial(source);
        }
        for(const child of object.children) shadeSubtree(child);
    }
    /** @returns {void} 로딩·LOD 처리가 끝난 이번 프레임의 메시만 반영하며 검사 패널을 다시 스캔하지 않습니다. */
    function shadeFrame(){
        restoreFrame(); usedSources.clear();
        if(available() && native.getVisible?.() !== false){
            const currentRoot = native._object || native.getGroup?.() || native.getScene?.();
            if(currentRoot) shadeSubtree(currentRoot);
        }
        for(const [source, material] of viewClones) if(!usedSources.has(source)){material.dispose(); viewClones.delete(source);}
    }
    /** @returns {void} 보기 방식에 속한 렌더 훅과 GPU 재질을 해제합니다. */
    function stopShading(){
        if(shadingMode === 'realistic') return;
        app.removeRenderBefore(updateKey); app.removeRenderAfter(updateKey);
        restoreFrame();
        for(const material of viewClones.values()) material.dispose();
        viewClones.clear(); usedSources.clear(); viewArrays = new WeakMap();
    }
    /** @param {'realistic'|'solid'|'normals'|'wireframe'} mode 전체 보기 방식 @returns {void} 개별 재질 편집값을 유지한 채 화면 표현만 바꿉니다. */
    function setShadingMode(mode){
        assertActive(); if(!['realistic', 'solid', 'normals', 'wireframe'].includes(mode)) throw new Error('지원하지 않는 보기 방식입니다.');
        if(shadingMode === mode) return;
        clearHighlights(); stopShading(); shadingMode = mode;
        if(mode !== 'realistic'){app.setRenderBefore(updateKey, shadeFrame); app.setRenderAfter(updateKey, restoreFrame);}
        redraw();
    }
    /** @param {object} child 검사할 객체 @param {object} parent 부모 후보 @returns {boolean} 같은 하위 트리 여부 */
    function beneath(child, parent){for(let current = child; current; current = current.parent){if(current === parent) return true;} return false;}
    /** @param {object} object 장면 객체 @returns {boolean} 부모까지 포함한 표시 상태 */
    function effectiveVisible(object){for(let current = object; current; current = current.parent){if(!current.visible) return false; if(current === root) break;} return true;}

    /** @param {object} object 장면 노드 @returns {boolean} 원본 형상에서 제외할 외곽선 또는 검사 표시 */
    function inspectorHelper(object){return object.isOutline || object.userData?._u3dGeometryOutline || object.userData?._u3dGeometryOutlineDepthOnly || object.userData?.quickFileInspectorMarker;}
    /** @param {object} object 장면 노드 @returns {boolean} 화면에서 선택할 수 있는 형상인지 여부 */
    function isPickable(object){return Boolean(object?.geometry && (object.isMesh || object.isLine || object.isPoints));}
    /**
     * 정적 장면의 경계·계층 재사용 여부를 좌표 전체 복사 없이 확인합니다.
     * 인스턴스·스키닝·모프·클립은 별도 버전 없이 정점이 변할 수 있어 기존 전체 계산을 유지합니다.
     * @returns {{values:Array<unknown>, dynamic:boolean}} 현재 연결·변환·형상 버전의 비교 자료
     */
    function readSceneFacts(){
        const values = []; let dynamic = false;
        /** @param {object} object 변환을 읽을 노드 @returns {void} 부모의 이동도 월드 경계 변경으로 감지합니다. */
        function transform(object){
            const p = object.position, q = object.quaternion, s = object.scale;
            values.push(object, p?.x, p?.y, p?.z, q?.x, q?.y, q?.z, q?.w, s?.x, s?.y, s?.z,
                object.matrixAutoUpdate, object.matrixWorldAutoUpdate);
            if(object.matrixAutoUpdate === false) values.push(...object.matrix.elements);
            if(object.matrixWorldAutoUpdate === false) values.push(...object.matrixWorld.elements);
        }
        for(let parent = root?.parent; parent; parent = parent.parent) transform(parent);
        const visit = object => {
            if(inspectorHelper(object)) return;
            transform(object);
            values.push(object.parent, object.name, object.type, object.visible, object.isMesh, object.isLine, object.isPoints);
            const geometry = object.geometry, position = geometry?.getAttribute?.('position'), index = geometry?.index;
            values.push(geometry, position, position?.version, position?.data?.version, position?.count, position?.itemSize,
                index, index?.version, index?.count);
            const actual = objectMaterials(object);
            if(Array.isArray(actual)) values.push(actual.length, ...actual); else values.push(actual);
            if(object.isSkinnedMesh || object.isInstancedMesh || object.isBatchedMesh || geometry?.isInstancedBufferGeometry || object.morphTargetInfluences?.length
                || Object.keys(geometry?.morphAttributes || {}).length || object.animations?.length) dynamic = true;
            for(const child of object.children || []) visit(child);
        };
        if(root) visit(root);
        return {values, dynamic};
    }
    /** @returns {void} 현재 레이어에 속한 실제 장면 노드와 자원을 읽습니다. */
    function scan(){
        if(available()) root = native._object || native.getGroup?.() || native.getScene?.();
        const facts = available() ? readSceneFacts() : {values: [], dynamic: false};
        let unchanged = available() && root && !facts.dynamic && sceneFacts?.length === facts.values.length;
        if(unchanged) for(let i = 0; i < facts.values.length; i++) if(facts.values[i] !== sceneFacts[i]){unchanged = false; break;}
        if(unchanged) return;
        sceneFacts = facts.values; sceneSummary = undefined;
        nodes = []; meshes = []; pickableObjects = []; materials = new Map(); materialMeshCounts = new Map(); clips = new Map();
        if(!available() || !root) return;
        root.updateWorldMatrix?.(true, true);
        const boundMaterials = new Set();
        const visit = (object, parentId = null, depth = 0, path = '', ordinal = 1) => {
            if(inspectorHelper(object)) return;
            const id = objectId(object), name = object.name || object.type || '이름 없는 객체';
            const entry = {object, id, parentId, name, type: object.type || 'Object3D', depth, path: path ? path + ' / ' + name : name};
            if(!object.name?.trim()) entry.unnamedOrdinal = ordinal;
            nodes.push(entry);
            if(!originalVisibility.has(object)) originalVisibility.set(object, object.visible);
            if(isPickable(object)){
                pickableObjects.push(object);
                if(object.isMesh) meshes.push(entry);
                const actualMaterials = objectMaterials(object);
                for(const material of Array.isArray(actualMaterials) ? actualMaterials : [actualMaterials]){
                    if(material){materials.set(materialId(material), material); boundMaterials.add(material);}
                }
                for(const id of new Set(meshMaterials(object))) materialMeshCounts.set(id, (materialMeshCounts.get(id) || 0) + 1);
            }
            for(const clip of object.animations || []){
                if(clip?.isAnimationClip || Array.isArray(clip?.tracks)) clips.set(clip.uuid || clip.name, {clip, root: object});
            }
            object.children?.forEach((child, index) => visit(child, id, depth + 1, entry.path, index + 1));
        };
        visit(root);
        // 상세 타일 교체 뒤에도 옛 메시의 정점 배열을 복원용 Map에 계속 보관하지 않습니다.
        const currentObjects = new Set(nodes.map(entry => entry.object));
        for(const [object, visible] of originalVisibility) if(!currentObjects.has(object)){
            object.visible = visible; originalVisibility.delete(object);
        }
        for(const [object, values] of originalMaterials) if(!currentObjects.has(object) || objectMaterials(object) !== values.applied){
            if(objectMaterials(object) === values.applied) assignMaterials(object, values.original);
            originalMaterials.delete(object);
        }
        for(const [source, material] of clones) if(!boundMaterials.has(material)){
            material.dispose(); clones.delete(source); cloneSources.delete(material);
        }
        for(const material of meshMaterialsOwned.keys()) if(!boundMaterials.has(material)){
            material.dispose(); meshMaterialsOwned.delete(material);
        }
        if(!nodes.some(entry => entry.id === selectedMeshId)) selectedMeshId = meshes[0]?.id || '';
        if(!materials.has(selectedMaterialId)) selectedMaterialId = pickableObjects[0] && meshMaterials(pickableObjects[0])[0] || '';
        if(!clips.has(selectedAnimationId)) selectedAnimationId = clips.keys().next().value || '';
    }

    /** @param {object} object 실제 메시 @returns {Array<string>} 연결된 재질 식별자 */
    function meshMaterials(object){const value = objectMaterials(object); return (Array.isArray(value) ? value : [value]).filter(Boolean).map(materialId);}
    /** @param {object} object 장면 객체 @param {boolean} [subtree=false] 하위 객체 포함 여부 @returns {object | null} 월드 경계와 크기 */
    function bounds(object, subtree = false){
        if(!object || !THREE?.Box3) return null;
        const box = new THREE.Box3();
        try {
            if(subtree){
                // 표시용 포인트·화살표가 원본 크기와 카메라 맞춤 범위를 바꾸지 않도록 실제 노드만 합칩니다.
                for(const entry of nodes) if(entry.object.geometry && beneath(entry.object, object)){
                    const childBounds = bounds(entry.object); if(childBounds) box.union(new THREE.Box3(new THREE.Vector3().copy(childBounds.min), new THREE.Vector3().copy(childBounds.max)));
                }
            }else if(object.isSkinnedMesh || object.isInstancedMesh){
                object.computeBoundingBox(); box.copy(object.boundingBox).applyMatrix4(object.matrixWorld);
            }else if(object.geometry){
                const geometry = object.geometry;
                const position = geometry.getAttribute?.('position'), previous = geometryBounds.get(geometry);
                if(!geometry.boundingBox || previous && (previous.position !== position || previous.version !== position?.version
                    || previous.dataVersion !== position?.data?.version || previous.count !== position?.count)) geometry.computeBoundingBox();
                geometryBounds.set(geometry, {position, version: position?.version, dataVersion: position?.data?.version, count: position?.count});
                box.copy(geometry.boundingBox).applyMatrix4(object.matrixWorld);
            }else box.setFromObject(object);
            if(box.isEmpty() || ![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)) return null;
            return {min: {x: box.min.x, y: box.min.y, z: box.min.z}, max: {x: box.max.x, y: box.max.y, z: box.max.z}};
        }catch {return null;}
    }
    /** @param {object | null} box 월드 경계 @returns {object | null} 좌표축별 크기 */
    function dimensions(box){return box ? {x: box.max.x - box.min.x, y: box.max.y - box.min.y, z: box.max.z - box.min.z} : null;}
    /** @param {object} object 실제 메시 @returns {{vertices:number,triangles:number}} 현재 형상의 정점·삼각형 수 */
    function counts(object){
        const geometry = object.geometry, instances = object.isInstancedMesh ? object.count : 1;
        const vertices = geometry?.getAttribute?.('position')?.count || 0;
        return {vertices: vertices * instances, triangles: Math.floor((geometry?.index?.count ?? vertices) / 3) * instances};
    }
    /** @param {string} value 이미지 주소 @returns {boolean} 안전한 이미지 표현에 사용할 주소인지 여부 */
    function imageUrl(value){return typeof value === 'string' && /^(?:blob:|https?:\/\/|data:image\/(?:png|jpeg|gif|webp|avif|bmp);)/i.test(value);}

    /** @param {import('three').Texture} texture 캐시에서 해제할 텍스처 @returns {void} 미리보기와 생성한 주소만 정리합니다. */
    function releasePreview(texture){
        const previous = previews.get(texture);
        if(!previous) return;
        texture.removeEventListener('dispose', previous.release);
        if(previous.image instanceof Blob) URL.revokeObjectURL(previous.value.url);
        previews.delete(texture);
    }

    /**
     * 원본 텍스처는 소유하지 않고 실제 이미지가 제공되는 경우에만 작은 미리보기를 만듭니다.
     * @param {import('three').Texture} texture 실제 텍스처
     * @returns {object} 미리보기 주소·크기와 미지원 사유
     */
    function preview(texture){
        const image = texture.image || texture.source?.data;
        const width = image?.naturalWidth || image?.videoWidth || image?.width || 0;
        const height = image?.naturalHeight || image?.videoHeight || image?.height || 0;
        const previous = previews.get(texture);
        if(previous?.image === image && previous.width === width && previous.height === height) return previous.value;
        releasePreview(texture);
        let url = '', reason = '';
        if(image instanceof Blob) url = URL.createObjectURL(image);
        else if(image && width && height && typeof document !== 'undefined' && !image.data && !Array.isArray(image)){
            try {
                const canvas = document.createElement('canvas'), ratio = Math.min(1, 256 / Math.max(width, height));
                canvas.width = Math.max(1, Math.round(width * ratio)); canvas.height = Math.max(1, Math.round(height * ratio));
                canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
                url = canvas.toDataURL('image/png');
            }catch {reason = '브라우저의 이미지 접근 정책으로 미리보기를 만들 수 없습니다.';}
        }
        const source = image?.currentSrc || image?.src;
        if(!url && imageUrl(source)) url = source;
        if(!url && !reason) reason = texture.isCompressedTexture || texture.isDataTexture
            ? '압축 텍스처·픽셀 버퍼는 원본 속성만 표시합니다.' : '이 텍스처에는 직접 표시할 수 있는 이미지가 없습니다.';
        const value = {url: imageUrl(url) ? url : '', width, height, previewSupported: imageUrl(url), reason: imageUrl(url) ? '' : reason};
        const release = () => releasePreview(texture);
        texture.addEventListener('dispose', release);
        previews.set(texture, {image, width, height, value, release});
        return value;
    }

    /** @param {object} material 실제 재질 @param {Set<import('three').Texture>} textures 현재 사용 중인 텍스처 @returns {Array<object>} 실제로 연결된 텍스처 슬롯 */
    function textureMaps(material, textures){
        return MAP_SLOTS.filter(slot => material[slot]?.isTexture).map(slot => {
            const texture = material[slot];
            textures.add(texture);
            const image = texture.image || texture.source?.data;
            // 많은 타일·재질을 조회할 때 선택하지 않은 이미지까지 캔버스로 복사하지 않습니다.
            const thumbnail = materialId(material) === selectedMaterialId ? preview(texture) : {url: '',
                width: image?.naturalWidth || image?.width || 0, height: image?.naturalHeight || image?.height || 0,
                previewSupported: false, reason: '재질을 선택하면 텍스처 미리보기를 준비합니다.'};
            return {key: materialId(material) + ':' + slot, slot, name: texture.name || slot, ...thumbnail};
        });
    }
    /** @param {object} material 실제 재질 @param {Set<import('three').Texture>} textures 현재 사용 중인 텍스처 @returns {object} 화면에 전달할 재질 속성 */
    function materialState(material, textures){
        return {id: materialId(material), name: material.name || '이름 없는 재질', type: material.type,
            color: material.color?.isColor ? '#' + material.color.getHexString() : null,
            opacity: material.opacity, roughness: material.roughness ?? null, metalness: material.metalness ?? null,
            side: material.side, transparent: material.transparent, wireframe: material.wireframe === true, visible: material.visible !== false,
            meshCount: materialMeshCounts.get(materialId(material)) || 0,
            maps: textureMaps(material, textures)};
    }
    /** @param {object} mixer 기존 믹서 @returns {boolean} SDK의 다른 컨트롤러가 갱신하는 믹서인지 여부 */
    function managedMixer(mixer){return app._mixerManager?.getControllers?.().some(controller => controller.getMixers?.().includes(mixer)) === true;}
    /** @param {object} entry 클립과 원본 루트 @returns {object | undefined} 해당 모델의 기존 믹서 */
    function existingMixer(entry){
        for(let object = entry.root; object; object = object.parent){
            if(object.mixer?.getRoot?.() === entry.root) return object.mixer;
            if(object === root) break;
        }
        const mixer = native?._mixer;
        return mixer?.getRoot?.() === entry.root ? mixer
            : Array.from(mixerOwners.values()).find(owner => owner.root === entry.root)?.mixer;
    }
    /** @returns {string} 애니메이션 조작을 제공하지 않는 구체적인 이유 */
    function animationSupport(){
        if(!clips.size) return '이 데이터에 애니메이션 클립이 포함되어 있지 않습니다.';
        if(definition?.type !== 'Static') return '이 레이어 형식에서는 모델 클립 재생을 연결하지 않습니다.';
        if(!THREE?.AnimationMixer || !app.setUpdateBefore || !app.removeUpdateBefore) return '현재 SDK에서 모델 클립 갱신을 연결할 수 없습니다.';
        const entry = clips.get(selectedAnimationId), mixer = entry && existingMixer(entry);
        if(!entry?.clip.tracks?.length || !Number.isFinite(entry.clip.duration) || entry.clip.duration <= 0){
            return '선택한 클립에 재생 가능한 트랙이나 시간이 없습니다.';
        }
        const owner = entry && playbackOwners.get(entry.root);
        if(owner && owner !== updateKey) return '다른 검사기가 이 모델의 애니메이션을 제어하고 있습니다.';
        if(mixer && managedMixer(mixer)) return 'SDK의 다른 애니메이션 컨트롤러가 이 모델을 재생하고 있습니다.';
        if(mixer && !mixerOwners.has(mixer) && mixer._actions?.some(value => value.isRunning?.() || value.isScheduled?.())){
            return '이 모델의 기존 재생을 보존하기 위해 검사기의 재생 조작을 사용하지 않습니다.';
        }
        return animationReason;
    }
    /** @returns {void} 이 검사기가 등록한 프레임 갱신만 해제합니다. */
    function detachUpdate(){if(updating){app.removeUpdateBefore(updateKey); updating = false;} lastTick = undefined;}
    /** @param {object} object 애니메이션 루트 @returns {void} 자동 갱신 설정을 바꾸지 않고 부모부터 행렬을 한 번 반영합니다. */
    function updateAnimationMatrices(object){
        object.parent?.updateWorldMatrix?.(true, false);
        object.traverse(node => {
            node.updateMatrix();
            if(node.parent) node.matrixWorld.multiplyMatrices(node.parent.matrixWorld, node.matrix);
            else node.matrixWorld.copy(node.matrix);
            node.matrixWorldNeedsUpdate = false;
        });
    }
    /** @returns {void} 외부 소유의 액션을 중단하지 않고 선택한 검사기 액션만 멈춥니다. */
    function stopAnimation(){detachUpdate(); action?.stop(); if(animation) updateAnimationMatrices(animation.entry.root); playing = false; paused = false; redraw();}

    /** @returns {void} 클립에 사용할 믹서·액션과 복원할 변환을 준비합니다. */
    function prepareAnimation(){
        assertActive(); scan();
        const reason = animationSupport();
        if(reason) throw new Error(reason);
        const entry = clips.get(selectedAnimationId);
        if(animation?.entry.clip === entry.clip) return;
        stopAnimation();
        let mixer = existingMixer(entry), owner = mixer && mixerOwners.get(mixer);
        if(!owner){
            const created = !mixer;
            mixer ||= new THREE.AnimationMixer(entry.root);
            owner = {mixer, created, root: entry.root, time: mixer.time, timeScale: mixer.timeScale, actions: new Map()};
            mixerOwners.set(mixer, owner);
            playbackOwners.set(entry.root, updateKey);
            entry.root.traverse(object => {
                if(object.userData?.quickFileInspectorMarker) return;
                if(!transforms.has(object)) transforms.set(object, {position: object.position.clone(), quaternion: object.quaternion.clone(), scale: object.scale.clone()});
            });
        }
        const previous = mixer.existingAction?.(entry.clip, entry.root);
        action = mixer.clipAction(entry.clip, entry.root);
        if(!owner.actions.has(action)) owner.actions.set(action, {existing: !!previous, clip: entry.clip,
            time: action.time, timeScale: action.timeScale, weight: action.weight, paused: action.paused,
            enabled: action.enabled, loop: action.loop, repetitions: action.repetitions, clampWhenFinished: action.clampWhenFinished});
        animation = {entry, mixer};
        action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
        action.clampWhenFinished = !loop;
        action.setEffectiveTimeScale(speed);
    }

    /** @param {number} now SDK에서 전달한 현재 시각(ms) @returns {void} 한 프레임의 클립을 한 번만 갱신합니다. */
    function updateAnimation(now){
        if(!available() || !playing){detachUpdate(); playing = false; return;}
        if(managedMixer(animation.mixer)){
            animationReason = 'SDK의 다른 컨트롤러가 재생을 인계하여 검사기 갱신을 종료했습니다.';
            detachUpdate(); playing = false; for(const listener of listeners) listener(); return;
        }
        const delta = lastTick === undefined ? 0 : Math.max(0, (now - lastTick) / 1000);
        lastTick = now;
        animation.mixer.update(delta);
        updateAnimationMatrices(animation.entry.root);
        geometryInspector?.update();
        app.drawWork?.(10);
        const finished = !loop && action.time >= animation.entry.clip.duration;
        if(finished){playing = false; paused = true; detachUpdate();}
        if(finished || now - lastNotice >= ANIMATION_NOTICE_INTERVAL){lastNotice = now; for(const listener of listeners) listener();}
    }

    /** @returns {object} 현재 장면·재질·클립의 읽기 전용 화면 상태 */
    function getState(){
        scan();
        const selected = nodes.find(entry => entry.id === selectedMeshId);
        geometryInspector?.setContext(selected?.object, meshes.map(entry => entry.object));
        geometryInspector?.update();
        const geometry = geometryInspector?.getState() || null;
        const geometryProbe = geometry ? geometry.highlight : geometryInspector?.getHighlight() || null;
        if(!sceneSummary){
            const meshStates = meshes.map(({object, ...entry}) => {
                const box = bounds(object);
                return {...entry, visible: object.visible, effectiveVisible: effectiveVisible(object),
                    materialIds: meshMaterials(object), ...counts(object), bounds: box, dimensions: dimensions(box)};
            });
            const box = available() ? bounds(root, true) : null;
            sceneSummary = {meshes: meshStates, bounds: box, dimensions: dimensions(box),
                vertices: meshStates.reduce((sum, mesh) => sum + mesh.vertices, 0),
                triangles: meshStates.reduce((sum, mesh) => sum + mesh.triangles, 0),
                hierarchy: nodes.map(({object, ...entry}) => ({...entry, isMesh: object.isMesh === true,
                    visible: object.visible, effectiveVisible: effectiveVisible(object)}))};
        }
        const textures = new Set();
        const materialStates = Array.from(materials.values(), material => materialState(material, textures));
        for(const texture of previews.keys()) if(!textures.has(texture)) releasePreview(texture);
        const maps = materialStates.flatMap(material => material.maps);
        if(!maps.some(map => map.key === selectedTextureKey)) selectedTextureKey = materialStates.find(material => material.id === selectedMaterialId)?.maps[0]?.key || '';
        const reason = available() ? animationSupport() : '검사할 미리보기가 해제되거나 교체되었습니다.';
        let selectedObject = null;
        if(isPickable(selected?.object)){
            const {object, id, name, type} = selected;
            const {vertices, triangles} = counts(object);
            selectedObject = {id, name, type, vertices, ...(object.isMesh ? {triangles} : {}),
                materialCount: meshMaterials(object).length, effectiveVisible: effectiveVisible(object)};
        }
        return {files: Array.from(definition?.quickSource?.files || [], file => ({path: file.path,
            name: file.file?.name || file.path?.split('/').at(-1), size: file.file?.size || 0, type: file.file?.type || ''})),
            stats: {meshCount: meshes.length, materialCount: materials.size,
                textureCount: textures.size,
                vertices: sceneSummary.vertices, triangles: sceneSummary.triangles,
                bounds: sceneSummary.bounds, dimensions: sceneSummary.dimensions, unit: '모델 좌표'}, meshes: sceneSummary.meshes,
            shadingMode, meshAppearance: meshAppearance(selected?.object), geometry, geometryProbe,
            hierarchy: sceneSummary.hierarchy,
            materials: materialStates, selectedMeshId, selectedMaterialId, selectedTextureKey, selectedObject,
            texture: maps.find(map => map.key === selectedTextureKey) || null,
            animations: {supported: !reason, reason, clips: Array.from(clips, ([id, entry]) => ({id, name: entry.clip.name || '이름 없는 클립', duration: entry.clip.duration})),
                selectedId: selectedAnimationId, playing, paused, time: action?.time || 0,
                duration: clips.get(selectedAnimationId)?.clip.duration || 0, speed, loop},
            capabilities: {meshes: meshes.length > 0, materials: materials.size > 0, textures: maps.length > 0, animation: !reason}};
    }

    /** @param {string} id 노드 식별자 @returns {object} 현재 레이어에 속한 노드 */
    function node(id){assertActive(); scan(); const value = nodes.find(entry => entry.id === id); if(!value) throw new Error('선택한 메시를 찾을 수 없습니다.'); return value.object;}
    /**
     * @param {string} id 메시 또는 그룹 식별자
     * @param {string} [pickedMaterialId] 클릭한 면의 실제 재질 식별자
     * @param {import('three').Intersection} [surface] Material 화면에서 클릭한 원본 표면
     * @returns {void} 현재 선택과 실제 표면의 텍스처 위치를 반영합니다.
     */
    function selectMesh(id, pickedMaterialId, surface){
        const object = node(id);
        if(id !== selectedMeshId) geometryInspector?.clear();
        setSelectedMesh(object, pickedMaterialId);
        let highlightedSurface = false;
        if(surface){
            const material = materials.get(selectedMaterialId);
            const keys = MAP_SLOTS.filter(slot => material?.[slot]?.isTexture).map(slot => selectedMaterialId + ':' + slot);
            if(!keys.includes(selectedTextureKey)) selectedTextureKey = keys[0] || '';
            const geometry = geometryContext(), texture = textureForKey(selectedTextureKey);
            geometry.clear();
            if(texture && surface.object === object) highlightedSurface = geometry.highlightSurfaceTexture(texture, selectedTextureKey, surface);
        }
        if(highlightedSurface) clearSelectionHighlight();
        else highlightObjects([object]);
        redraw();
    }
    /**
     * 재질·텍스처·정점 선택을 유지하며 해당 객체를 강조합니다.
     * @param {string} id 메시 식별자
     * @returns {void}
     * @throws {Error} 검사기가 해제되었거나 메시를 찾을 수 없는 경우
     */
    function highlightMesh(id){highlightObjects([node(id)]); redraw();}
    /** @param {object} object 선택한 장면 객체 @param {string} [pickedMaterialId] Material 화면에서 클릭한 면의 재질 @returns {void} 메시와 연결된 재질 선택을 반영합니다. */
    function setSelectedMesh(object, pickedMaterialId){
        selectedMeshId = objectId(object);
        const ids = meshMaterials(object), next = ids.includes(pickedMaterialId) ? pickedMaterialId : ids[0];
        const keepTexture = pickedMaterialId !== undefined && next === selectedMaterialId;
        if(next) selectedMaterialId = next;
        if(!keepTexture) selectedTextureKey = '';
    }
    /** @param {object} object 선택한 선 또는 점 @returns {void} 원본 형상·재질을 소유하지 않는 강조 사본을 붙입니다. */
    function highlightLineOrPoint(object){
        const materials = objectMaterials(object);
        const copies = (Array.isArray(materials) ? materials : [materials]).map(material => {
            if(!material?.color || !material.visible || material.opacity === 0) return null;
            const copy = material.clone();
            copy.color.setHex(0xffb300);
            copy.vertexColors = false;
            copy.depthWrite = false;
            if(object.isPoints) copy.size *= 1.4;
            return copy;
        });
        if(!copies.some(Boolean)) return;
        const Shape = object.isPoints ? THREE.Points : object.isLineLoop ? THREE.LineLoop
            : object.isLineSegments ? THREE.LineSegments : THREE.Line;
        const material = Array.isArray(materials) ? copies.map((copy, index) => copy || materials[index]) : copies[0];
        const overlay = new Shape(object.geometry, material);
        overlay.userData.quickFileInspectorMarker = true;
        overlay.raycast = () => {};
        overlay.layers.mask = object.layers.mask;
        overlay.frustumCulled = object.frustumCulled;
        overlay.renderOrder = object.renderOrder + 1;
        object.add(overlay);
        selectionOverlays.push({overlay, copies});
    }
    /** @param {Array<object>} objects 선택 대상 @returns {void} 표시 중인 대상들에 얇은 파동을 세 번 표시합니다. */
    function highlightObjects(objects){
        clearSelectionHighlight();
        const Barrier = sdk.effect?.U3dObjectBarrier;
        highlightedObjects = objects.filter(effectiveVisible);
        const targets = highlightedObjects.filter(object => !object.isLine && !object.isPoints);
        if(Barrier && targets.length){
            barrier = new Barrier(app);
            for(const object of targets) barrier.setBarrier(object, {mode: Barrier.MODE.BOUNCE, color: 0xffb300, opacity: 1, lineWidth: SELECTION_WIDTH_SCALE, bounceSpeed: SELECTION_PULSES_PER_SECOND, farPoint: {enabled: false}}, false);
        }
        for(const object of highlightedObjects) if(object.isLine || object.isPoints) highlightLineOrPoint(object);
        if(barrier || selectionOverlays.length){
            highlightTimer = setTimeout(() => {clearSelectionHighlight(); redraw();}, SELECTION_PULSE_COUNT / SELECTION_PULSES_PER_SECOND * 1000);
        }
    }
    /** @returns {void} 이 검사기가 소유한 선택 강조만 해제합니다. */
    function clearSelectionHighlight(){
        clearTimeout(highlightTimer); highlightTimer = undefined;
        if(barrier) for(const object of highlightedObjects) if(!object.isLine && !object.isPoints) barrier.removeBarrier(object, false);
        for(const {overlay, copies} of selectionOverlays){
            overlay.removeFromParent();
            for(const material of copies) material?.dispose();
        }
        selectionOverlays.length = 0;
        barrier?.dispose(); barrier = undefined; highlightedObjects = [];
    }
    /** @returns {void} 숨기거나 다른 데이터를 검사할 때 선택·정점 표시를 정리합니다. */
    function clearHighlights(){clearSelectionHighlight(); geometryInspector?.clear(); redraw();}
    /** @param {string} id 노드 식별자 @param {boolean} visible 표시 여부 @returns {void} 해당 노드만 표시합니다. */
    function setMeshVisible(id, visible){node(id).visible = !!visible; if(highlightedObjects.some(object => !effectiveVisible(object))) clearHighlights(); redraw();}
    /** @param {string} id 노드 식별자 @returns {void} 선택 노드의 부모와 하위 트리만 표시합니다. */
    function isolateMesh(id){const target = node(id); for(const entry of nodes) entry.object.visible = beneath(entry.object, target) || beneath(target, entry.object); redraw();}
    /** @returns {void} 검사 전에 표시되던 장면 구조를 복원합니다. */
    function showAllMeshes(){assertActive(); scan(); for(const entry of nodes) entry.object.visible = originalVisibility.get(entry.object); redraw();}
    /** @param {boolean} visible 전체 메시 표시 여부 @returns {void} 현재 장면의 메시 가시성을 한 번에 바꿉니다. */
    function setAllMeshesVisible(visible){
        assertActive(); scan();
        for(const {object} of meshes){
            object.visible = visible;
            if(!visible) continue;
            for(let current = object; current !== root && current.parent; current = current.parent) current.parent.visible = true;
        }
        if(visible) redraw(); else clearHighlights();
    }
    /**
     * @param {string} id 노드 식별자
     * @param {function(object): (boolean | Promise<boolean>)} [fitBounds] 뷰어 카메라를 메시·그룹 영역으로 이동하는 함수
     * @returns {Promise<boolean>} 해당 메시·그룹 영역으로 이동한 결과
     */
    async function fitMesh(id, fitBounds = box => app.fitExtentToBoundingBox(box, false)){
        const box = bounds(node(id), true);
        return box ? await fitBounds(box) !== false : false;
    }
    /** @param {string} id 재질 식별자 @returns {void} 실제 연결된 재질을 선택합니다. */
    function selectMaterial(id){
        assertActive(); scan(); if(!materials.has(id)) throw new Error('선택한 재질을 찾을 수 없습니다.');
        geometryInspector?.clear(); selectedMaterialId = id; selectedTextureKey = '';
        highlightObjects(pickableObjects.filter(object => meshMaterials(object).includes(id))); redraw();
    }
    /** @param {boolean} visible 선택 재질 표시 여부 @returns {void} 공유 원본 대신 선택 재질의 소유 사본을 표시·숨김 처리합니다. */
    function setMaterialVisible(visible){
        editableMaterial().visible = !!visible;
        if(!visible) geometryInspector?.clear();
        clearSelectionHighlight(); redraw();
    }
    /** @param {string} key 텍스처 슬롯 식별자 @returns {import('three').Texture | undefined} 현재 재질에 연결된 텍스처 */
    function textureForKey(key){
        for(const material of materials.values()) for(const slot of MAP_SLOTS){
            if(material[slot]?.isTexture && materialId(material) + ':' + slot === key) return material[slot];
        }
    }
    /** @param {string} key 텍스처 슬롯 식별자 @returns {void} 실제 텍스처 슬롯을 선택합니다. */
    function selectTexture(key){
        assertActive(); scan();
        if(!textureForKey(key)) throw new Error('선택한 텍스처를 찾을 수 없습니다.');
        geometryInspector?.clear(); selectedTextureKey = key;
    }

    /** @returns {object} 외부 레이어와 원본을 건드리지 않는 선택 재질의 사본 */
    function editableMaterial(){
        assertActive(); scan();
        const current = materials.get(selectedMaterialId);
        if(!current) throw new Error('변경할 재질이 없습니다.');
        const source = sourceMaterial(current);
        if(clones.has(source)) return clones.get(source);
        const clone = source.clone();
        clone.onBeforeCompile = source.onBeforeCompile;
        clone.customProgramCacheKey = source.customProgramCacheKey;
        clones.set(source, clone); cloneSources.set(clone, source);
        for(const object of pickableObjects){
            const actual = objectMaterials(object), list = Array.isArray(actual) ? actual : [actual];
            if(!list.some(material => sourceMaterial(material) === source)) continue;
            if(!originalMaterials.has(object)) originalMaterials.set(object, {original: actual, applied: actual});
            const value = Array.isArray(actual) ? list.map(material => sourceMaterial(material) === source ? clone : material) : clone;
            assignMaterials(object, value); originalMaterials.get(object).applied = value;
        }
        return clone;
    }
    /** @param {boolean} enabled 와이어프레임 표시 @returns {void} 선택 재질에만 반영합니다. */
    function setWireframe(enabled){const material = editableMaterial(); material.wireframe = !!enabled; material.needsUpdate = true; redraw();}
    /** @param {number} opacity 불투명도(0~1) @returns {void} 선택 재질의 불투명도를 변경합니다. */
    function setOpacity(opacity){
        if(!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw new RangeError('불투명도는 0부터 1 사이여야 합니다.');
        const material = editableMaterial(); material.opacity = opacity;
        material.transparent = opacity < 1 || sourceMaterial(material).transparent; material.needsUpdate = true; redraw();
    }
    /** @param {object | undefined} object 선택한 노드 @returns {object | null} 선택 메시의 재질별 차이와 개별 표시 설정 */
    function meshAppearance(object){
        if(!object?.isMesh) return null;
        const actual = objectMaterials(object), list = (Array.isArray(actual) ? actual : [actual]).filter(Boolean);
        if(!list.length) return null;
        return {materialCount: list.length, opacity: list[0].opacity,
            mixedOpacity: list.some(material => material.opacity !== list[0].opacity), wireframe: list.every(material => material.wireframe === true)};
    }
    /** @returns {Array<object>} 선택 메시에만 연결한 재질 사본 목록 */
    function editableMeshMaterials(){
        assertActive(); scan();
        const object = node(selectedMeshId);
        if(!object.isMesh) throw new Error('재질을 조절할 메시를 선택해주세요.');
        const actual = objectMaterials(object), list = (Array.isArray(actual) ? actual : [actual]).filter(Boolean);
        if(!list.length) throw new Error('선택한 메시의 재질이 없습니다.');
        if(!originalMaterials.has(object)) originalMaterials.set(object, {original: actual, applied: actual});
        const copies = new Map();
        const edited = list.map(material => {
            if(meshMaterialsOwned.has(material)) return material;
            if(copies.has(material)) return copies.get(material);
            const clone = material.clone(); clone.onBeforeCompile = material.onBeforeCompile; clone.customProgramCacheKey = material.customProgramCacheKey;
            meshMaterialsOwned.set(clone, {transparent: material.transparent}); copies.set(material, clone);
            return clone;
        });
        const value = Array.isArray(actual) ? edited : edited[0]; assignMaterials(object, value);
        originalMaterials.get(object).applied = value;
        selectedMaterialId = materialId(edited[0]);
        return edited;
    }
    /** @param {number} opacity 불투명도(0~1) @returns {void} 다른 메시의 공유 재질을 바꾸지 않고 선택 메시만 변경합니다. */
    function setMeshOpacity(opacity){
        if(!Number.isFinite(opacity) || opacity < 0 || opacity > 1) throw new RangeError('불투명도는 0부터 1 사이여야 합니다.');
        for(const material of editableMeshMaterials()){
            material.opacity = opacity; material.transparent = opacity < 1 || meshMaterialsOwned.get(material).transparent; material.needsUpdate = true;
        }
        redraw();
    }
    /** @param {boolean} enabled 와이어프레임 표시 @returns {void} 선택 메시의 재질 사본에만 적용합니다. */
    function setMeshWireframe(enabled){for(const material of editableMeshMaterials()){material.wireframe = !!enabled; material.needsUpdate = true;} redraw();}
    /** @returns {object} 선택 메시와 실제 장면의 형상 검사기 @throws {Error} 형상 검사 모듈을 불러오지 못한 경우 */
    function geometryContext(){
        assertActive(); scan();
        if(!geometryInspector) throw new Error('형상 검사 모듈을 불러오지 못했습니다.');
        geometryInspector.setContext(nodes.find(entry => entry.id === selectedMeshId)?.object, meshes.map(entry => entry.object)); return geometryInspector;
    }
    /** @param {string} name 속성 이름 @param {number} start 시작 행 @param {number} size 요청 행 수 @returns {object} 제한된 속성 값 페이지 */
    function readGeometry(name, start, size){return geometryContext().readPage(name, start, size);}
    /** @returns {boolean} 마지막 장면 조사에서 선택할 수 있는 표시 객체가 있었는지 여부 */
    function hasPickableObject(){
        return Boolean(geometryInspector && available() && pickableObjects.some(object => !object._disposed && !object._sleeping && effectiveVisible(object)));
    }
    /** @param {{x:number,y:number}} ndc 화면 정규화 좌표 @returns {{id:string,distance:number,materialId:string,surface:import('three').Intersection} | undefined} 현재 레이어의 객체·재질과 내부 선택용 원본 표면. 화면 상태에는 원본 객체를 포함하지 않습니다. */
    function pickObject(ndc){
        if(!available() || !geometryInspector) return;
        scan();
        const hit = geometryInspector.pickObject(ndc, app.getCamera?.(), pickableObjects);
        if(hit) return {id: objectId(hit.object), distance: hit.distance, materialId: materialId(hit.material), surface: hit.surface};
    }
    /** @param {{x:number,y:number}} ndc 화면 정규화 좌표 @param {string} name 속성 이름 @param {boolean} pin 클릭 고정 @returns {Promise<boolean>} 메시와 대응 정점을 찾았는지 여부 */
    async function pickGeometry(ndc, name, pin){
        const object = await geometryContext().pick(ndc, app.getCamera?.(), name, pin);
        if(!object || !available()) return false;
        if(objectId(object) !== selectedMeshId){
            clearSelectionHighlight();
            setSelectedMesh(object);
        }
        return true;
    }
    /** @param {string} name 속성 이름 @param {number} row 행 번호 @param {boolean} pin 클릭 고정 @returns {Promise<void>} 실제 정점 표시 완료 */
    function highlightVertex(name, row, pin){return geometryContext().highlightVertex(name, row, pin);}
    /** @param {string} key 실제 텍스처 슬롯 @param {{u:number,v:number}|null} uv 이미지 기준 좌표 @param {boolean} pin 클릭 고정 @returns {Promise<void>} 텍스처 사용 위치 표시 완료 */
    function highlightTexture(key, uv, pin){
        const geometry = geometryContext(), texture = textureForKey(key);
        if(texture) return geometry.highlightTexture(texture, uv, pin);
        throw new Error('표시할 텍스처를 찾을 수 없습니다.');
    }
    /** @returns {Promise<void>} 마우스 표시 종료와 클릭 고정 복원 완료 */
    function clearGeometryPreview(){return geometryContext().clearPreview();}
    /** @returns {void} 고정된 형상 표시를 해제합니다. */
    function clearGeometryHighlight(){geometryInspector?.clear();}
    /** @param {string} id 클립 식별자 @returns {void} 재생할 실제 클립을 선택합니다. */
    function animationSelect(id){assertActive(); scan(); if(!clips.has(id)) throw new Error('선택한 애니메이션 클립이 없습니다.'); stopAnimation(); animation = undefined; action = undefined; selectedAnimationId = id; animationReason = '';}
    /** @returns {void} 현재 클립을 SDK의 단일 갱신 경로에서 재생합니다. */
    function animationPlay(){prepareAnimation(); action.paused = false; action.play(); playing = true; paused = false;
        if(!updating){app.setUpdateBefore(updateKey, updateAnimation); updating = true;} redraw();}
    /** @returns {void} 현재 자세를 유지한 채 갱신 등록을 해제합니다. */
    function animationPause(){assertActive(); if(action) action.paused = true; playing = false; paused = !!action; detachUpdate(); redraw();}
    /** @returns {void} 선택한 검사기 액션을 정지하고 시작 상태로 되돌립니다. */
    function animationStop(){assertActive(); stopAnimation();}
    /** @param {number} time 클립 시간(초) @returns {void} 해당 자세를 한 번 적용합니다. */
    function animationSeek(time){
        if(!Number.isFinite(time)) throw new RangeError('애니메이션 시간을 확인해주세요.');
        prepareAnimation(); action.paused = false; action.play(); action.time = Math.max(0, Math.min(animation.entry.clip.duration, time));
        animation.mixer.update(0); updateAnimationMatrices(animation.entry.root); action.paused = !playing; paused = !playing; redraw();
    }
    /** @param {number} value 양수인 재생 배율 @returns {void} 검사기 액션의 배율만 변경합니다. */
    function animationSpeed(value){assertActive(); if(!Number.isFinite(value) || value <= 0) throw new RangeError('재생 속도는 양수여야 합니다.'); speed = value; action?.setEffectiveTimeScale(speed);}
    /** @param {boolean} value 반복 여부 @returns {void} 검사기 액션의 반복만 변경합니다. */
    function animationLoop(value){assertActive(); loop = !!value; action?.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); if(action) action.clampWhenFinished = !loop;}
    /** @param {function():void} listener 재생 중 100ms 간격의 시간 변경 알림 @returns {function():void} 구독 해제 함수 */
    function subscribe(listener){assertActive(); listeners.add(listener); return () => listeners.delete(listener);}

    /** @returns {void} 소유한 변경·갱신·미리보기만 정리하며 원본 텍스처와 레이어를 해제하지 않습니다. */
    function dispose(){
        if(disposed) return;
        clearSelectionHighlight();
        stopShading(); shadingMode = 'realistic';
        geometryInspector?.dispose();
        stopAnimation(); disposed = true; listeners.clear();
        for(const [object, visible] of originalVisibility) object.visible = visible;
        for(const [object, values] of originalMaterials) if(object.material === values.applied) object.material = values.original;
        for(const material of clones.values()) material.dispose();
        for(const material of meshMaterialsOwned.keys()) material.dispose();
        meshMaterialsOwned.clear();
        for(const owner of mixerOwners.values()){
            if(playbackOwners.get(owner.root) === updateKey) playbackOwners.delete(owner.root);
            for(const [ownedAction, previous] of owner.actions){
                ownedAction.stop();
                if(previous.existing){
                    const {existing, clip, ...values} = previous;
                    Object.assign(ownedAction, values);
                    ownedAction.setEffectiveTimeScale(previous.timeScale);
                    ownedAction.setEffectiveWeight(previous.weight);
                }
                else owner.mixer.uncacheAction(previous.clip, owner.root);
            }
            if(owner.created) owner.mixer.uncacheRoot(owner.root);
            else {owner.mixer.time = owner.time; owner.mixer.timeScale = owner.timeScale;}
        }
        for(const [object, values] of transforms){object.position.copy(values.position); object.quaternion.copy(values.quaternion); object.scale.copy(values.scale); object.updateMatrix();}
        for(const owner of mixerOwners.values()) updateAnimationMatrices(owner.root);
        for(const texture of previews.keys()) releasePreview(texture);
        originalVisibility.clear(); originalMaterials.clear(); clones.clear(); cloneSources.clear(); transforms.clear(); mixerOwners.clear();
        nodes = []; meshes = []; pickableObjects = []; materials.clear(); materialMeshCounts.clear(); clips.clear(); action = animation = root = native = undefined;
        sceneFacts = sceneSummary = undefined;
        app = wrapper = definition = undefined;
    }

    scan();
    return {getState, setShadingMode, selectMesh, highlightMesh, setMeshVisible, isolateMesh, showAllMeshes, setAllMeshesVisible, fitMesh, setWireframe, setOpacity, setMeshOpacity, setMeshWireframe,
        readGeometry, hasPickableObject, pickObject, pickGeometry, highlightVertex, highlightTexture, clearGeometryPreview, clearGeometryHighlight, clearSelectionHighlight, clearHighlights,
        /** @param {object} target 화면 정규 좌표를 받을 벡터 @returns {boolean} 선택 정점이 화면 안에 있는지 여부 */
        projectVertex(target){return geometryInspector?.projectVertex(app.getCamera?.(), target) === true;},
        selectMaterial, setMaterialVisible, selectTexture, animationSelect, animationPlay, animationPause, animationStop, animationSeek,
        animationSpeed, animationLoop, subscribe, dispose};
}

export default {create};

const MAX_PAGE_SIZE = 64, MAX_MARKERS = 64, SEARCH_CHUNK = 2048;
const NORMAL_ARROW_COLOR = 0xffb300, SURFACE_RADIUS_PX = 18;
const SURFACE_PULSE_MS = 850;
const SURFACE_ANCHOR_BATCH = 16;

/**
 * 실제 BufferGeometry 조회와 정점·텍스처 위치 표시의 수명을 관리합니다.
 * @param {object} THREE 현재 SDK의 Three 네임스페이스
 * @param {function():void} redraw 장면 갱신 요청
 * @param {function(object):object|Array<object>} [getMaterials] 실제 편집 대상 재질 조회
 * @param {function():void} [drawPulse=redraw] 파동 재생 중 활성 렌더링 요청
 * @returns {object} 제한된 페이지 조회와 표시·해제 API
 */
export function createGeometryInspector(THREE, redraw, getMaterials = object => object.material, drawPulse = redraw){
    let selected, selectedGeometry, objects = [], searchSources, disposed = false, pinned, revision = 0, result = null;
    const markers = [];
    const probePulseProgress = {value: 1};
    const probeInk = {value: new THREE.Color(0x9a3a0d)}, probeAccent = {value: new THREE.Color(0xea6a1b)};
    let pulseFrame;
    const point = new THREE.Vector3(), temporary = new THREE.Vector3(), matrix = new THREE.Matrix4();
    const normalMatrix = new THREE.Matrix3(), direction = new THREE.Vector3(), endpoint = new THREE.Vector3(), worldScale = new THREE.Vector3();
    const surfaceOrigin = new THREE.Vector3(), surfaceEdge = new THREE.Vector3(), barycentric = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    const pixelCache = new Map(); let pixelCanvas, pixelContext;
    const sampleUV = new THREE.Vector2();
    /** @param {number} value 픽셀 인덱스 @param {number} size 축 크기 @param {number} wrap 감싸기 방식 @returns {number} 실제 이미지 안의 픽셀 인덱스 */
    function wrappedPixel(value, size, wrap){
        if(wrap === THREE.RepeatWrapping) return (value % size + size) % size;
        if(wrap === THREE.MirroredRepeatWrapping){const repeated = (value % (size * 2) + size * 2) % (size * 2); return repeated < size ? repeated : size * 2 - 1 - repeated;}
        return Math.max(0, Math.min(size - 1, value));
    }
    /** @param {object} texture 실제 이미지 맵 @param {object} uv 원본 UV @param {number} channel 색상 성분 @returns {number | null} 텍셀 중심과 보간을 반영한 정규화 성분 */
    function pixel(texture, uv, channel){
        const image = texture.image || texture.source?.data, width = image?.width || image?.naturalWidth, height = image?.height || image?.naturalHeight;
        if(!width || !height || Array.isArray(image)) return null;
        if(texture.matrixAutoUpdate) texture.updateMatrix();
        texture.transformUv(sampleUV.copy(uv));
        const x = sampleUV.x * width - .5, y = sampleUV.y * height - .5;
        if(texture.magFilter === THREE.NearestFilter) return readPixel(image, width, height, wrappedPixel(Math.round(x), width, texture.wrapS), wrappedPixel(Math.round(y), height, texture.wrapT), channel);
        let value = 0;
        for(let dy = 0; dy < 2; dy++) for(let dx = 0; dx < 2; dx++){
            const sample = readPixel(image, width, height, wrappedPixel(Math.floor(x) + dx, width, texture.wrapS), wrappedPixel(Math.floor(y) + dy, height, texture.wrapT), channel);
            if(sample === null) return null;
            value += sample * (dx ? x - Math.floor(x) : 1 - (x - Math.floor(x))) * (dy ? y - Math.floor(y) : 1 - (y - Math.floor(y)));
        }
        return value;
    }
    /** @param {object} image 실제 이미지 @param {number} width 가로 크기 @param {number} height 세로 크기 @param {number} x 픽셀 열 @param {number} y 픽셀 행 @param {number} channel 색상 성분 @returns {number | null} 한 픽셀의 성분 */
    function readPixel(image, width, height, x, y, channel){
        if(image.data?.BYTES_PER_ELEMENT === 1 && image.data.length === width * height * 4) return image.data[(y * width + x) * 4 + channel] / 255;
        if(typeof document === 'undefined') return null;
        let cache = pixelCache.get(image);
        if(!cache){if(pixelCache.size >= 8) pixelCache.delete(pixelCache.keys().next().value); cache = new Map(); pixelCache.set(image, cache);}
        const key = y * width + x; let values = cache.get(key);
        if(!values){
            try {
                if(!pixelCanvas){pixelCanvas = document.createElement('canvas'); pixelCanvas.width = pixelCanvas.height = 1; pixelContext = pixelCanvas.getContext('2d', {willReadFrequently: true});}
                if(!pixelContext) return null;
                pixelContext.clearRect(0, 0, 1, 1); pixelContext.drawImage(image, x, y, 1, 1, 0, 0, 1, 1); values = pixelContext.getImageData(0, 0, 1, 1).data;
                if(cache.size >= 128) cache.clear(); cache.set(key, values);
            }catch {return null;}
        }
        return values[channel] / 255;
    }
    /** @param {object} material 실제 재질 @param {object} geometry 실제 형상 @param {object} anchor 표면 위치 @returns {boolean} 알파 잘라내기를 통과하는 표면 여부 */
    function alphaVisible(material, geometry, anchor){
        if(material.visible === false || material.opacity === 0) return false;
        if(!(material.alphaTest > 0)) return true;
        let alpha = material.opacity ?? 1;
        for(const [texture, channel] of [[material.map, 3], [material.alphaMap, 1]]){
            if(!texture) continue;
            const attribute = geometry.getAttribute(texture.channel ? 'uv' + texture.channel : 'uv'); if(!attribute) continue;
            let u = 0, v = 0;
            anchor.vertices.forEach((vertex, index) => {u += attribute.getX(vertex) * anchor.weights[index]; v += attribute.getY(vertex) * anchor.weights[index];});
            const value = pixel(texture, sampleUV.set(u, v), channel); if(value !== null) alpha *= value;
        }
        return alpha >= material.alphaTest;
    }
    /** @returns {void} 표시용 객체만 제거하고 원본 형상과 재질은 유지합니다. */
    function removeMarkers(){
        if(pulseFrame !== undefined) cancelAnimationFrame(pulseFrame);
        pulseFrame = undefined;
        probePulseProgress.value = 1;
        for(const {owner, marker, arrows} of markers){
            owner?.remove(marker);
            if(!marker || !marker.material) continue;
            for(const material of Array.isArray(marker.material) ? marker.material : [marker.material]) material.dispose();
            if(!arrows) continue;
            for(const arrow of arrows){owner.remove(arrow); arrow.dispose();}
        }
        markers.length = 0;
    }
    /** @returns {void} 새 위치를 고정할 때 한 번만 표면 파동을 그리고 종료합니다. */
    function playSurfacePulse(){
        if(typeof requestAnimationFrame !== 'function' || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
        const start = performance.now();
        probePulseProgress.value = 0;
        const frame = now => {
            probePulseProgress.value = Math.max(0, Math.min(1, (now - start) / SURFACE_PULSE_MS));
            pulseFrame = probePulseProgress.value < 1 ? requestAnimationFrame(frame) : undefined;
            drawPulse();
        };
        drawPulse();
        pulseFrame = requestAnimationFrame(frame);
    }
    /** @returns {void} 해제한 검사기의 늦은 조작을 차단합니다. */
    function active(){if(disposed) throw new DOMException('형상 검사기가 해제되었습니다.', 'AbortError');}
    /** @param {object} owner 원본 메시 @returns {object} 현재 장면 연결의 최상위 객체 */
    function sourceRoot(owner){while(owner.parent) owner = owner.parent; return owner;}
    /** @param {object} owner 원본 메시 @param {object} geometry 표시·검색이 참조한 형상 @param {object} root 시작 시 장면 연결 @returns {boolean} 원본이 같은 장면·형상으로 남아 있는지 여부 */
    function currentSource(owner, geometry, root){return objects.includes(owner) && owner.geometry === geometry && sourceRoot(owner) === root;}
    /** @returns {boolean} 표시·검색 원본의 삭제·교체만 무효화하고 애니메이션과 무관한 장면 변경은 유지합니다. */
    function syncContext(){
        const changed = selected?.geometry !== selectedGeometry
            || markers.some(({owner, marker, root}) => !currentSource(owner, marker.geometry, root))
            || searchSources?.some(({owner, geometry, root}) => !currentSource(owner, geometry, root));
        selectedGeometry = selected?.geometry;
        if(changed){clear(); return false;}
        return true;
    }
    /** @param {number} version 검색 시작 시 요청 번호 @returns {boolean} 비동기 검색의 원본과 요청이 여전히 유효한지 여부 */
    function currentSearch(version){return !disposed && version === revision && syncContext();}
    /** @param {object} object 선택 메시 @param {Array<object>} meshes 현재 모델의 메시 @returns {void} 장면 선택을 동기화합니다. */
    function setContext(object, meshes){
        const mesh = object?.isMesh ? object : undefined;
        const changed = mesh !== selected;
        selected = mesh; objects = meshes;
        if(changed){selectedGeometry = mesh?.geometry; clear();}
        else syncContext();
    }
    /** @param {object} attribute 실제 속성 @param {string} name 속성 이름 @returns {object} 배열을 복사하지 않는 속성 정보 */
    function describe(attribute, name){return {name, count: attribute.count, itemSize: attribute.itemSize, normalized: attribute.normalized === true,
        type: (attribute.array || attribute.data?.array)?.constructor?.name || '확인 불가', version: attribute.version ?? attribute.data?.version ?? 0};}
    /** @returns {object | null} 선택 형상의 구조 정보 */
    function getState(){
        const geometry = selected?.geometry;
        if(!geometry) return null;
        return {id: geometry.uuid, name: geometry.name || selected.name || 'Geometry', meshId: selected.uuid,
            attributes: Object.entries(geometry.attributes || {}).map(([name, attribute]) => describe(attribute, name)),
            index: geometry.index ? describe(geometry.index, 'index') : null,
            drawRange: {start: geometry.drawRange.start, count: Number.isFinite(geometry.drawRange.count) ? geometry.drawRange.count : null},
            groups: geometry.groups.map(group => ({...group})), instances: selected.isInstancedMesh ? selected.count : 1,
            highlight: getHighlight()};
    }
    /** @returns {object | null} 원본 객체 참조를 포함하지 않는 현재 표시 대상 */
    function getHighlight(){return result ? {...result, uv: result.uv ? {...result.uv} : null} : null;}
    /** @param {string} name 속성 이름 @param {number} start 시작 행 @param {number} [size=32] 요청 행 수 @returns {object} 최대 64행의 실제 값 */
    function readPage(name, start = 0, size = 32){
        active();
        const attribute = name === 'index' ? selected?.geometry?.index : selected?.geometry?.getAttribute(name);
        if(!attribute) throw new Error('선택한 형상 속성이 없습니다.');
        if(!Number.isInteger(start) || start < 0 || !Number.isInteger(size) || size < 1) throw new RangeError('조회할 행 번호와 개수를 확인해주세요.');
        const end = Math.min(attribute.count, start + Math.min(size, MAX_PAGE_SIZE)), rows = [];
        for(let row = start; row < end; row++){
            const values = Array.from({length: attribute.itemSize}, (_, component) => component < 4 ? attribute[['getX', 'getY', 'getZ', 'getW'][component]](row) : attribute.getComponent(row, component));
            const vertex = name === 'index' ? values[0] : row;
            rows.push({row, values, vertex, canHighlight: Number.isInteger(vertex) && vertex >= 0 && vertex < (selected.geometry.getAttribute('position')?.count || 0)});
        }
        return {...describe(attribute, name), start, rows};
    }
    /** @param {object} owner 실제 메시 @param {object} anchor 정점 또는 삼각형 위치 @param {object} target 결과 벡터 @returns {object} 변형을 반영한 로컬 좌표 */
    function position(owner, anchor, target){
        target.set(0, 0, 0);
        anchor.vertices.forEach((vertex, index) => {owner.getVertexPosition(vertex, temporary); target.addScaledVector(temporary, anchor.weights[index]);});
        if(owner.isInstancedMesh){owner.getMatrixAt(anchor.instanceId ?? 0, matrix); target.applyMatrix4(matrix);}
        return target;
    }
    /** @param {object} owner 정점이 속한 메시 @param {object} anchor 정점과 선택 면 @returns {object} 변형과 인스턴스 배치가 반영된 메시 로컬 법선 */
    function markerNormal(owner, anchor){
        if(anchor.triangle){
            const [a, b, c] = anchor.triangle;
            owner.getVertexPosition(a, surfaceOrigin);
            owner.getVertexPosition(b, surfaceEdge).sub(surfaceOrigin);
            owner.getVertexPosition(c, direction).sub(surfaceOrigin);
            direction.crossVectors(surfaceEdge, direction).normalize();
        }else{
            const normals = owner.geometry.getAttribute('normal');
            if(normals) direction.fromBufferAttribute(normals, anchor.vertices[0]);
            else direction.set(0, 0, 0);
        }
        if(owner.isInstancedMesh) direction.applyNormalMatrix(normalMatrix.getNormalMatrix(matrix));
        return direction;
    }

    /**
     * 링이 원본 메시의 삼각형에 투영되도록 같은 형상을 빌려 표시합니다.
     * @param {object} owner 클릭한 메시
     * @param {Array<object>} anchors 같은 재질·인스턴스에 속한 제한된 표면 위치
     * @returns {object} 원본 형상을 소유하지 않는 표면 표시 메시
     */
    function createSurfaceMarker(owner, anchors){
        const capacity = anchors.length === 1 ? 1 : SURFACE_ANCHOR_BATCH, materialIndex = anchors[0].materialIndex;
        const viewport = new THREE.Vector4(), modelView = new THREE.Matrix4(), viewCenter = new THREE.Vector3();
        const centers = anchors.map(() => new THREE.Vector3()), normals = anchors.map(() => new THREE.Vector3());
        const uniforms = {probeRadius: {value: 0},
            probeCenters: {value: Array.from({length: capacity}, () => new THREE.Vector4())},
            probeNormals: {value: Array.from({length: capacity}, () => new THREE.Vector3())}, probeCount: {value: anchors.length},
            probeInk, probeAccent, probePulseProgress};
        const source = getMaterials(owner);
        const materials = (Array.isArray(source) ? source : [source]).map((original, index) => {
            const material = new THREE.MeshBasicMaterial({
                side: original?.side ?? THREE.DoubleSide, transparent: true, depthTest: true, depthWrite: false, toneMapped: false, forceSinglePass: true,
                alphaTest: original?.alphaTest || 0, map: original?.alphaTest ? original.map : null,
                alphaMap: original?.alphaTest ? original.alphaMap : null
            });
            material.visible = original?.visible !== false && (materialIndex === undefined || index === materialIndex);
            material.customProgramCacheKey = () => 'file-inspector-surface-' + capacity;
            material.onBeforeCompile = shader => {
                Object.assign(shader.uniforms, uniforms);
                shader.vertexShader = 'uniform float probeRadius;\nvarying vec3 vProbeSurface;\n' + shader.vertexShader.replace('#include <project_vertex>', `
                    #include <project_vertex>
                    vProbeSurface = mvPosition.xyz;
                    // 원본 면과 깊이가 겹칠 때만 아주 작게 분리하고 화면 위치는 그대로 둡니다.
                    float bias = probeRadius / 128.0;
                    if (isPerspectiveMatrix(projectionMatrix)) {
                        mvPosition.xyz *= 1.0 - min(bias / max(-mvPosition.z, 1e-6), 0.01);
                    } else {
                        mvPosition.z += bias;
                    }
                    gl_Position = projectionMatrix * mvPosition;
                `);
                shader.fragmentShader = `uniform vec4 probeCenters[${capacity}];
                    uniform vec3 probeNormals[${capacity}];
                    uniform int probeCount;
                    uniform vec3 probeInk;
                    uniform vec3 probeAccent;
                    uniform float probePulseProgress;
                    varying vec3 vProbeSurface;
                    float probeBand(float radius, float center, float width, float edge) {
                        return 1.0 - smoothstep(width, width + edge, abs(radius - center));
                    }
                    vec4 probeColor(vec4 centerRadius, vec3 probeNormal) {
                        if (centerRadius.w <= 0.0) return vec4(0.0);
                        vec3 delta = vProbeSurface - centerRadius.xyz;
                        float height = dot(delta, probeNormal);
                        float radius = length(delta - probeNormal * height) / centerRadius.w;
                        float edge = max(fwidth(radius), 0.015);
                        // 선택 면 주변의 실제 표면에만 링을 입혀 공중이나 뒤쪽 면에는 그리지 않습니다.
                        if (abs(height) > centerRadius.w * 0.45) return vec4(0.0);
                        float pulse = 0.0;
                        if (probePulseProgress < 1.0) {
                            float progress = probePulseProgress;
                            float waveRadius = mix(0.85, 2.15, progress * (2.0 - progress));
                            float envelope = smoothstep(0.0, 0.12, progress) * (1.0 - smoothstep(0.32, 1.0, progress));
                            float wave = probeBand(radius, waveRadius, 0.045, edge);
                            float halo = probeBand(radius, waveRadius, 0.11, edge) * 0.17;
                            pulse = max(wave * 0.58, halo) * envelope;
                        }
                        if (radius > 1.0 + edge && pulse < 0.002) return vec4(0.0);
                        float outer = probeBand(radius, 0.85, 0.060, edge);
                        float glow = (1.0 - smoothstep(0.35, 1.0, radius)) * 0.12;
                        float rim = 1.0 - smoothstep(0.19, 0.19 + edge, radius);
                        float core = 1.0 - smoothstep(0.11, 0.11 + edge, radius);
                        vec3 color = mix(probeInk, probeAccent, pulse);
                        color = mix(color, probeInk, rim);
                        color = mix(color, vec3(1.0, 0.39, 0.06), core);
                        return vec4(color, max(outer * 0.93, max(max(glow, pulse), rim)));
                    }
                    ${shader.fragmentShader}`.replace('#include <alphatest_fragment>', `
                    #include <alphatest_fragment>
                    vec4 probeResult = vec4(0.0);
                    for (int probe = 0; probe < ${capacity}; probe++) {
                        if (probe >= probeCount) break;
                        vec4 sampleColor = probeColor(probeCenters[probe], probeNormals[probe]);
                        if (sampleColor.a > probeResult.a) probeResult = sampleColor;
                    }
                    if (probeResult.a <= 0.0) discard;
                    diffuseColor = probeResult;
                `);
            };
            return material;
        });
        const material = Array.isArray(source) ? materials : materials[0];
        const surface = owner.isSkinnedMesh
            ? new THREE.SkinnedMesh(owner.geometry, material)
            : new THREE.Mesh(owner.geometry, material);
        if(owner.isSkinnedMesh){
            surface.bindMode = owner.bindMode;
            surface.bind(owner.skeleton, owner.bindMatrix);
        }
        if(owner.morphTargetInfluences) surface.morphTargetInfluences = owner.morphTargetInfluences;
        surface.userData.quickFileProbePositions = centers;
        surface.userData.quickFileProbeNormals = normals;
        surface.userData.quickFileProbePosition = centers[0];
        surface.userData.quickFileProbeNormal = normals[0];
        // 외곽선 패스가 표시 메시를 원본의 추가 면으로 수집하지 않게 합니다.
        surface.userData._u3dGeometryOutline = true;
        surface.layers.mask = owner.layers.mask;
        surface.raycast = () => {};
        surface.onBeforeRender = (renderer, _scene, camera) => {
            renderer.getCurrentViewport(viewport);
            modelView.multiplyMatrices(camera.matrixWorldInverse, owner.matrixWorld);
            const height = Math.max(1, viewport.w / renderer.getPixelRatio());
            normalMatrix.getNormalMatrix(modelView);
            uniforms.probeRadius.value = 0;
            for(let index = 0; index < anchors.length; index++){
                viewCenter.copy(centers[index]).applyMatrix4(modelView);
                const normal = uniforms.probeNormals.value[index].copy(normals[index]).applyNormalMatrix(normalMatrix);
                const distance = camera.isOrthographicCamera ? 1 : -viewCenter.z;
                const radius = distance > 0 && normal.lengthSq() > 0
                    ? (SURFACE_RADIUS_PX * 2 * distance) / (height * camera.projectionMatrix.elements[5]) : 0;
                uniforms.probeCenters.value[index].set(viewCenter.x, viewCenter.y, viewCenter.z, radius);
                uniforms.probeRadius.value = Math.max(uniforms.probeRadius.value, radius);
            }
        };
        return surface;
    }
    /** @returns {void} 애니메이션으로 변한 표면 위치와 법선을 기존 표시 객체에 반영합니다. */
    function update(){
        if(!syncContext()) return;
        for(const {owner, marker, anchors, arrows} of markers){
            const anchor = anchors[0];
            anchors.forEach((value, index) => {
                position(owner, value, marker.userData.quickFileProbePositions[index]);
                marker.userData.quickFileProbeNormals[index].copy(markerNormal(owner, value));
            });
            if(owner.isInstancedMesh){
                marker.matrixAutoUpdate = false;
                marker.matrix.copy(matrix);
            }
            marker.updateWorldMatrix(true, false);
            arrows.forEach(arrow => {
                position(owner, anchor, point);
                normalMatrix.getNormalMatrix(owner.isInstancedMesh ? matrix.premultiply(owner.matrixWorld) : owner.matrixWorld);
                direction.fromArray(anchor.normal).applyMatrix3(normalMatrix).normalize();
                owner.getWorldScale(worldScale);
                const length = Math.max(.001, (owner.geometry.boundingSphere?.radius || 1) * worldScale.length() * .08);
                endpoint.copy(point).applyMatrix4(owner.matrixWorld).addScaledVector(direction, length);
                owner.worldToLocal(endpoint).sub(point);
                arrow.position.copy(point); arrow.setDirection(direction.copy(endpoint).normalize()); arrow.setLength(endpoint.length()); arrow.updateWorldMatrix(true, true);
            });
        }
    }
    /** @param {Map<object,Array<object>>} anchors 메시별 위치 @returns {void} 위치 표시와 법선 방향을 장면에 연결합니다. */
    function display(anchors){
        removeMarkers();
        for(const [owner, values] of anchors){
            const groups = new Map();
            for(const anchor of values){
                const key = (anchor.materialIndex ?? '') + ':' + (anchor.instanceId ?? '');
                if(!groups.has(key)) groups.set(key, []);
                groups.get(key).push(anchor);
            }
            // 반복 UV도 같은 원본 형상을 위치마다 다시 그리지 않도록 작은 묶음으로 표시합니다.
            for(const group of groups.values()) for(let start = 0; start < group.length; start += SURFACE_ANCHOR_BATCH){
                const batch = group.slice(start, start + SURFACE_ANCHOR_BATCH), anchor = batch[0];
                const marker = createSurfaceMarker(owner, batch);
                marker.name = '형상 위치 표시'; marker.userData.quickFileInspectorMarker = true; marker.frustumCulled = marker.isMesh && owner.frustumCulled; marker.renderOrder = 10000;
                const arrows = [];
                if(anchor.normal){
                    const arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 1, NORMAL_ARROW_COLOR);
                    // Three의 공유 기본 형상을 해제하지 않도록 이 표시가 소유한 사본만 사용합니다.
                    arrow.line.geometry = arrow.line.geometry.clone(); arrow.cone.geometry = arrow.cone.geometry.clone();
                    arrow.userData.quickFileInspectorMarker = true;
                    arrow.traverse(child => {child.renderOrder = 10001; if(child.material){child.material.depthTest = true; child.material.depthWrite = false;}});
                    owner.geometry.computeBoundingSphere(); owner.add(arrow); arrows.push(arrow);
                }
                owner.add(marker); markers.push({owner, marker, root: sourceRoot(owner), arrows, anchors: batch});
            }
        }
        update(); redraw();
    }
    /**
     * 속성 행의 위치를 표시하고 새로 고정할 때 표면 파동을 재생합니다.
     * @param {string} attribute 속성 이름
     * @param {number} row 행 번호
     * @param {boolean} [pin=false] 클릭 고정 여부
     * @param {{face: number, triangle: Array<number>, weights: Array<number>, instanceId?: number}} [hit] 클릭한 표면과 인스턴스
     * @param {boolean} [pulse=pin] 표면 파동을 재생할지 여부
     * @returns {Promise<void>} 정점 표시 완료
     */
    async function highlightVertex(attribute, row, pin = false, hit, pulse = pin){
        const page = readPage(attribute, row, 1), entry = page.rows[0];
        if(!entry?.canHighlight) throw new Error('이 행에 대응하는 위치 정점이 없습니다.');
        const request = {type: 'vertex', object: selected, attribute, row, hit};
        if(pin) pinned = request;
        revision++; searchSources = undefined; result = {type: 'vertex', attribute, row, vertex: entry.vertex, pinned: pin};
        if(hit){result.source = 'model'; result.face = hit.face;}
        const anchor = {vertices: hit?.triangle ?? [entry.vertex], weights: hit?.weights ?? [1], instanceId: hit?.instanceId, triangle: hit?.triangle};
        const geometry = selected.geometry;
        if(!hit && !geometry.getAttribute('normal')){
            const index = geometry.index;
            let corner = entry.vertex;
            if(index){
                for(corner = 0; corner < index.count && index.getX(corner) !== entry.vertex; corner++){}
            }
            const start = corner - corner % 3;
            if(start + 2 < (index?.count ?? geometry.attributes.position.count)){
                anchor.triangle = [start, start + 1, start + 2].map(offset => index ? index.getX(offset) : offset);
            }
        }
        if(attribute === 'normal') {direction.fromArray(entry.values).normalize(); anchor.normal = direction.toArray(); result.normal = {x: direction.x, y: direction.y, z: direction.z};}
        display(new Map([[selected, [anchor]]]));
        if(pulse) playSurfacePulse();
    }
    /**
     * 실제로 표시할 수 있는 객체만 광선 교차 검사에 포함합니다.
     * @param {{x:number,y:number}} ndc 화면 정규화 좌표
     * @param {import('three').Camera} camera 현재 카메라
     * @param {Array<import('three').Object3D>} candidates 검사 대상 객체
     * @returns {Array<import('three').Intersection>} 광선과 만난 표면
     */
    function intersect(ndc, camera, candidates){
        active(); if(!camera || !Number.isFinite(ndc.x) || !Number.isFinite(ndc.y)) return [];
        const visible = candidates.filter(candidate => {
            for(let object = candidate; object; object = object.parent) if(!object.visible || object._disposed || object._sleeping) return false;
            candidate.updateWorldMatrix(true, false);
            return true;
        });
        camera.updateWorldMatrix(true, false);
        raycaster.layers.mask = camera.layers.mask;
        raycaster.setFromCamera(ndc, camera);
        return raycaster.intersectObjects(visible, false);
    }
    /** @param {import('three').Intersection} hit 교차 후보 @returns {boolean} 표시되는 재질과 만났는지 여부 */
    function visibleHit({object, face, barycoord, instanceId}){
        if(instanceId !== undefined && (object.getVisibilityAt?.(instanceId) === false || object.getActiveAt?.(instanceId) === false)) return false;
        const materials = getMaterials(object);
        const material = Array.isArray(materials) ? materials[face?.materialIndex ?? 0] : materials;
        if(!material || material.visible === false || material.opacity === 0) return false;
        return !face || !barycoord || alphaVisible(material, object.geometry, {vertices: [face.a, face.b, face.c], weights: barycoord.toArray()});
    }
    /**
     * 정점·텍스처 검사 상태를 바꾸지 않고 화면에서 가장 가까운 객체를 찾습니다.
     * @param {{x:number,y:number}} ndc 화면 정규화 좌표
     * @param {import('three').Camera} camera 현재 카메라
     * @param {Array<import('three').Object3D>} candidates 검사 대상 객체
     * @returns {{object:import('three').Object3D,distance:number,material:import('three').Material,surface:import('three').Intersection} | undefined} 실제 객체·면 재질과 내부 선택용 원본 교차 정보
     */
    function pickObject(ndc, camera, candidates){
        let nearest;
        for(const hit of intersect(ndc, camera, candidates)){
            const world = temporary.copy(hit.point);
            // 확장 인스턴스 메시의 광선 교차 결과는 객체 로컬 좌표로 반환됩니다.
            if(hit.object.isInstancedMesh2) world.applyMatrix4(hit.object.matrixWorld);
            const distance = world.distanceTo(raycaster.ray.origin);
            const depth = -world.applyMatrix4(camera.matrixWorldInverse).z;
            if(depth < camera.near || depth > camera.far || (nearest && distance >= nearest.distance) || !visibleHit(hit)) continue;
            const actual = getMaterials(hit.object);
            nearest = {object: hit.object, distance, material: Array.isArray(actual) ? actual[hit.face?.materialIndex ?? 0] : actual, surface: hit};
        }
        return nearest;
    }
    /**
     * 현재 파일에서 클릭한 메시의 가장 가까운 정점을 속성의 행에 연결합니다.
     * @param {{x:number,y:number}} ndc 화면 정규화 좌표
     * @param {import('three').Camera} camera 현재 카메라
     * @param {string} attribute 선택 속성
     * @param {boolean} [pin=false] 클릭 고정
     * @returns {Promise<object | undefined>} 위치를 표시한 메시
     */
    async function pick(ndc, camera, attribute, pin = false){
        active(); if(!camera || !Number.isFinite(ndc.x) || !Number.isFinite(ndc.y)) return;
        const hit = intersect(ndc, camera, objects).find(candidate => candidate.face && visibleHit(candidate));
        if(!hit){if(!pin) await clearPreview(); return;}
        const {object, instanceId} = hit;
        const vertices = [hit.face.a, hit.face.b, hit.face.c]; let nearest = 0, distance = Infinity;
        const corners = vertices.map(vertex => position(object, {vertices: [vertex], weights: [1], instanceId}, new THREE.Vector3()).applyMatrix4(object.matrixWorld));
        corners.forEach((corner, index) => {
            const next = corner.distanceToSquared(hit.point);
            if(next < distance){distance = next; nearest = index;}
        });
        const vertex = vertices[nearest];
        let row = attribute === 'index' ? hit.faceIndex * 3 + nearest : vertex;
        const count = attribute === 'index' ? object.geometry.index?.count : object.geometry.getAttribute(attribute)?.count;
        if(!Number.isInteger(row) || !(row < count)){attribute = 'position'; row = vertex;}
        const weights = hit.barycoord || THREE.Triangle.getBarycoord(hit.point, corners[0], corners[1], corners[2], barycentric);
        if(!weights) return;
        setContext(object, objects);
        await highlightVertex(attribute, row, pin, {face: hit.faceIndex, triangle: vertices, weights: weights.toArray(), instanceId});
        return object;
    }
    /** @param {object} camera 현재 렌더 카메라 @param {object} target 결과 벡터 @returns {boolean} 화면 안에 표시할 정점 마커가 있는지 여부 */
    function projectVertex(camera, target){
        const activeMarker = markers[0];
        if(!activeMarker || !camera || result?.type !== 'vertex' || result.source !== 'model') return false;
        const {owner, marker} = activeMarker;
        for(let node = marker; node; node = node.parent) if(!node.visible) return false;
        camera.updateWorldMatrix(true, false);
        owner.localToWorld(target.copy(marker.userData.quickFileProbePosition)).project(camera);
        return Math.abs(target.x) <= 1 && Math.abs(target.y) <= 1 && Math.abs(target.z) <= 1;
    }
    /** @param {object} candidate 후보 텍스처 @param {object} texture 기준 텍스처 @returns {boolean} 같은 이미지 자원을 사용하는지 여부 */
    function sameTexture(candidate, texture){return candidate === texture || Boolean(candidate?.isTexture && (candidate.source && candidate.source === texture.source || candidate.image && candidate.image === texture.image));}
    /** @param {object} request 모델에서 고정한 실제 면과 이미지 좌표 @param {boolean} pulse 새 클릭의 파동 재생 여부 @returns {boolean} 표면 표시 완료 */
    function pinTextureSurface(request, pulse){
        revision++; searchSources = undefined; pinned = request;
        result = {type: 'texture', source: 'model', textureKey: request.textureKey, uv: {...request.uv},
            matches: 1, found: 1, objects: 1, markedObjects: 1, limited: false, pinned: true};
        display(new Map([[request.object, [request.anchor]]]));
        if(pulse) playSurfacePulse();
        return true;
    }
    /**
     * 클릭한 실제 면의 UV를 선택 맵의 이미지 좌표로 변환하고 그 표면 한 곳에 고정합니다.
     * @param {import('three').Texture} texture 선택한 재질의 맵
     * @param {string} textureKey 화면의 텍스처 슬롯 식별자
     * @param {import('three').Intersection} surface 광선과 만난 실제 표면
     * @returns {boolean} 실제 UV가 있는 표면을 표시했는지 여부
     */
    function highlightSurfaceTexture(texture, textureKey, surface){
        active();
        const owner = surface.object, face = surface.face;
        if(owner !== selected || !face || texture.mapping !== THREE.UVMapping) return false;
        const geometry = owner.geometry, attribute = geometry.getAttribute(texture.channel ? 'uv' + texture.channel : 'uv');
        const vertices = [face.a, face.b, face.c];
        if(!attribute || !vertices.every(vertex => Number.isInteger(vertex) && vertex >= 0 && vertex < attribute.count)) return false;
        let weights = surface.barycoord;
        if(!weights){
            const corners = vertices.map(vertex => position(owner, {vertices: [vertex], weights: [1], instanceId: surface.instanceId}, new THREE.Vector3()).applyMatrix4(owner.matrixWorld));
            const location = surface.point.clone();
            if(owner.isInstancedMesh2) location.applyMatrix4(owner.matrixWorld);
            weights = THREE.Triangle.getBarycoord(location, corners[0], corners[1], corners[2], barycentric);
        }
        if(!weights || ![weights.x, weights.y, weights.z].every(Number.isFinite)) return false;
        const values = weights.toArray(), uv = new THREE.Vector2();
        vertices.forEach((vertex, index) => {uv.x += attribute.getX(vertex) * values[index]; uv.y += attribute.getY(vertex) * values[index];});
        if(texture.matrixAutoUpdate) texture.updateMatrix();
        texture.transformUv(uv);
        if(![uv.x, uv.y].every(Number.isFinite)) return false;
        const anchor = {vertices, weights: values, triangle: vertices, instanceId: surface.instanceId,
            materialIndex: Array.isArray(getMaterials(owner)) ? face.materialIndex ?? 0 : 0};
        return pinTextureSurface({type: 'texture-surface', object: owner, anchor, textureKey, uv: {u: uv.x, v: uv.y}}, true);
    }
    /**
     * 텍스처의 같은 픽셀에 해당하는 표면을 UV 삼각형의 무게중심 좌표로 찾습니다.
     * @param {object} texture 실제 텍스처
     * @param {{u:number,v:number}|null} uv 이미지 왼쪽 위 기준 정규화 커서 좌표
     * @param {boolean} [pin=false] 클릭 고정
     * @param {boolean} [pulse=pin] 새 고정 위치의 표면 파동 재생 여부
     * @returns {Promise<void>} 현재 요청이 유효할 때 표시 완료
     */
    async function highlightTexture(texture, uv = null, pin = false, pulse = pin){
        active();
        if(uv && (![uv.u, uv.v].every(Number.isFinite) || uv.u < 0 || uv.u > 1 || uv.v < 0 || uv.v > 1)) throw new RangeError('텍스처 좌표는 0부터 1 사이여야 합니다.');
        const request = {type: 'texture', texture, uv}; if(pin) pinned = request;
        const version = ++revision, anchors = new Map(); let matches = 0, checked = 0, limited = false, found = 0;
        const matching = objects.filter(owner => {const actual = getMaterials(owner); return (Array.isArray(actual) ? actual : [actual]).some(material => material?.visible !== false && Object.values(material || {}).some(value => sameTexture(value, texture)));});
        searchSources = matching.slice(0, MAX_MARKERS).map(owner => ({owner, geometry: owner.geometry, root: sourceRoot(owner)}));
        const perObject = Math.max(1, Math.floor(MAX_MARKERS / Math.max(1, matching.length)));
        limited = matching.length > MAX_MARKERS;
        for(const owner of matching.slice(0, MAX_MARKERS)){
            if(!currentSearch(version)) return;
            const actual = getMaterials(owner), materials = Array.isArray(actual) ? actual : [actual];
            const slots = materials.map(material => [...new Set(Object.values(material || {}).filter(value => sameTexture(value, texture)))]);
            const geometry = owner.geometry, positions = geometry?.getAttribute('position');
            if(!positions?.count) continue;
            const index = geometry.index, count = index?.count ?? positions.count;
            const begin = geometry.drawRange.start, end = Math.min(count, begin + geometry.drawRange.count);
            if(!uv){
                const groups = Array.isArray(actual) ? geometry.groups : [{start: 0, count, materialIndex: 0}];
                const group = groups.find(({start, count: size, materialIndex}) => slots[materialIndex]?.length
                    && materials[materialIndex].visible !== false && materials[materialIndex].opacity !== 0
                    && Math.max(begin, start) + 2 < Math.min(end, start + size));
                if(!group) continue;
                const start = Math.max(begin, group.start), triangle = [0, 1, 2].map(offset => index ? index.getX(start + offset) : start + offset);
                anchors.set(owner, [{vertices: [triangle[0]], weights: [1], triangle, materialIndex: group.materialIndex}]);
                continue;
            }
            const values = [];
            let objectMatches = 0, random = 0x12345678;
            for(let offset = begin; offset + 2 < end; offset += 3){
                if(disposed || version !== revision) return;
                const group = geometry.groups.find(entry => offset >= entry.start && offset < entry.start + entry.count);
                const candidates = slots[Array.isArray(actual) ? group?.materialIndex ?? 0 : 0] || [];
                for(const candidate of candidates){
                    const attribute = geometry.getAttribute(candidate.channel ? 'uv' + candidate.channel : 'uv');
                    if(!attribute) continue;
                    if(candidate.matrixAutoUpdate) candidate.updateMatrix();
                    const vertices = [0, 1, 2].map(delta => index ? index.getX(offset + delta) : offset + delta);
                    const coordinates = vertices.map(vertex => {const value = new THREE.Vector2(attribute.getX(vertex), attribute.getY(vertex)).applyMatrix3(candidate.matrix); if(candidate.flipY) value.y = 1 - value.y; return value;});
                    const [a, b, c] = coordinates, determinant = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
                    if(Math.abs(determinant) < 1e-12) continue;
                    const repeatU = candidate.wrapS !== THREE.ClampToEdgeWrapping, repeatV = candidate.wrapT !== THREE.ClampToEdgeWrapping;
                    const minU = repeatU ? Math.floor(Math.min(a.x, b.x, c.x)) : 0, maxU = repeatU ? Math.floor(Math.max(a.x, b.x, c.x)) : 0;
                    const minV = repeatV ? Math.floor(Math.min(a.y, b.y, c.y)) : 0, maxV = repeatV ? Math.floor(Math.max(a.y, b.y, c.y)) : 0;
                    if(maxU - minU > 8 || maxV - minV > 8) limited = true;
                    for(let tileU = minU; tileU <= Math.min(maxU, minU + 8); tileU++) for(let tileV = minV; tileV <= Math.min(maxV, minV + 8); tileV++){
                        const u = tileU + (candidate.wrapS === THREE.MirroredRepeatWrapping && Math.abs(tileU % 2) === 1 ? 1 - uv.u : uv.u);
                        const v = tileV + (candidate.wrapT === THREE.MirroredRepeatWrapping && Math.abs(tileV % 2) === 1 ? 1 - uv.v : uv.v);
                        const x = ((b.y - c.y) * (u - c.x) + (c.x - b.x) * (v - c.y)) / determinant;
                        const y = ((c.y - a.y) * (u - c.x) + (a.x - c.x) * (v - c.y)) / determinant, z = 1 - x - y;
                        if(x >= -1e-6 && y >= -1e-6 && z >= -1e-6){
                            const anchor = {vertices, weights: [x, y, z], triangle: vertices, materialIndex: Array.isArray(actual) ? group?.materialIndex ?? 0 : 0};
                            if(!alphaVisible(materials[Array.isArray(actual) ? group?.materialIndex ?? 0 : 0], geometry, anchor)) continue;
                            objectMatches++; found++;
                            // 반복 UV가 많은 모델도 처음 발견한 잎에만 몰리지 않도록 메시별 제한된 표본을 유지합니다.
                            random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
                            const slot = objectMatches <= perObject ? values.length : Math.floor(random / 4294967296 * objectMatches);
                            if(slot < perObject) values[slot] = anchor;
                            if(objectMatches > perObject) limited = true;
                        }
                    }
                }
                if(++checked % SEARCH_CHUNK === 0){
                    await new Promise(resolve => setTimeout(resolve, 0));
                    if(!currentSearch(version)) return;
                }
            }
            if(values.length){anchors.set(owner, values); matches += values.length;}
        }
        if(!currentSearch(version)) return;
        searchSources = undefined;
        result = {type: 'texture', uv, matches: uv ? matches : anchors.size, found, objects: matching.length, markedObjects: anchors.size, limited, pinned: pin}; display(anchors);
        if(pulse) playSurfacePulse();
    }
    /** @returns {Promise<void>} 마우스 미리보기를 끝내고 클릭으로 고정한 표시를 복원합니다. */
    async function clearPreview(){
        active(); syncContext(); revision++; searchSources = undefined;
        if(pinned?.type === 'vertex' && pinned.object === selected) await highlightVertex(pinned.attribute, pinned.row, true, pinned.hit, false);
        else if(pinned?.type === 'texture-surface' && pinned.object === selected) pinTextureSurface(pinned, false);
        else if(pinned?.type === 'texture') await highlightTexture(pinned.texture, pinned.uv, true, false);
        else {result = null; removeMarkers(); redraw();}
    }
    /** @returns {void} 고정 표시와 현재 표시를 모두 지웁니다. */
    function clear(){revision++; searchSources = pinned = result = undefined; removeMarkers(); if(!disposed) redraw();}
    /** @returns {void} 표시 전용 리소스와 모든 원본 참조를 해제합니다. */
    function dispose(){if(disposed) return; clear(); pixelCanvas = pixelContext = undefined; pixelCache.clear(); disposed = true; selected = selectedGeometry = undefined; objects = [];}
    return {setContext, getState, getHighlight, readPage, highlightVertex, highlightTexture, highlightSurfaceTexture, clearPreview, clear, update, projectVertex, dispose, pick, pickObject};
}
