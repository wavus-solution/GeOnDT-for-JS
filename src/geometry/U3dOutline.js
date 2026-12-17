//@ts-check
import * as THREE from 'three';
import {bindOutlineOpaqueDepth, bindOutlineNormalMaterial, bindOutlineViewportCulling, withOutlineRenderState} from '@union3d/geometry/U3dOutline.internal';

/** @type {WeakMap<import('three').Object3D, U3dOutline>} */
const owners = new WeakMap();
/** @type {WeakMap<import('three').Object3D, import('three').Material | Array<import('three').Material>>} */
const colorMaterials = new WeakMap();
/** @type {WeakMap<import('three').Object3D, import('three').Material | Array<import('three').Material>>} */
const styleMaterials = new WeakMap();

/**
 * 도형의 생성 훅을 호출하고 자동 외곽선의 등록·교체·렌더 연결·해제를 관리합니다.
 * 도형당 외곽선 렌더 객체 하나를 owner._outline에 보관하며 getOutlineObject()로 조회합니다.
 *
 * @ignore
 */
export class U3dOutline {
    /**
     * 외곽선을 추출할 형상을 가지며 생성된 외곽선을 자식으로 포함하는 실제 렌더 메시입니다.
     *
     * @type {UGeometryOutlineTarget | undefined}
     */
    _targetMesh;
    /** @type {number} */ #renderOrderOffset = 0;
    /**
     * 외곽선의 스타일·생성 방법·수명을 관리하는 소유 도형입니다. 실제 렌더 메시와 다를 수 있습니다.
     *
     * @type {any}
     */
    #owner;

    /**
     * 외곽선을 관리할 도형을 저장합니다.
     *
     * @param {import('@union3d/geometry/U3dGeometry').U3dGeometry} owner 외곽선 스타일과 _createOutline 생성 훅을 제공하는 도형
     */
    constructor(owner) { this.#owner = owner; }

    /**
     * 자동 외곽선에 연결된 AO 계산용 법선 재질을 반환합니다.
     *
     * @param {import('three').Object3D} object AO에 기록할 외곽선
     */
    static _getNormalMaterial(object) {
        return owners.has(object) ? object.userData._u3dGeometryOutlineNormalMaterial : undefined;
    }

    /**
     * 색상·투명도 등 외곽선 스타일을 갱신할 원본 재질을 반환합니다.
     *
     * @param {import('three').Object3D & Partial<{material: import('three').Material | Array<import('three').Material>}>} object 스타일을 갱신할 객체
     */
    static _getStyleMaterial(object) {
        return styleMaterials.get(object)
            ?? (object.material === U3dOutline._getNormalMaterial(object) || object.userData._u3dGeometryOutlineDepthOnly
                ? colorMaterials.get(object) : object.material);
    }

    /**
     * 임시 렌더링 중 스타일 갱신에 사용할 원본 재질을 지정하고 이전 연결을 반환합니다.
     *
     * @param {import('three').Object3D} object 임시 재질을 사용하는 객체
     * @param {import('three').Material | Array<import('three').Material> | undefined} material 원본 재질. undefined면 연결 해제
     */
    static _setStyleMaterial(object, material) {
        const previous = styleMaterials.get(object);
        if (material) styleMaterials.set(object, material);
        else styleMaterials.delete(object);
        return previous;
    }

    /**
     * 객체의 재질을 보조 렌더링용으로 교체하고 복원에 필요한 기존 재질과 스타일 연결을 저장합니다.
     * 중첩 패스도 색상 원본을 유지합니다.
     *
     * @param {Array<U3dOutlineMaterialState>} records 복원할 상태를 쌓을 배열
     * @param {import('three').Mesh} object 임시 재질을 적용할 객체
     * @param {import('three').Material | Array<import('three').Material>} material 보조 패스 재질
     * @param {import('three').Material | Array<import('three').Material>} [originalMaterial=object.material] 복원할 재질
     *
     * @ignore
     */
    static _pushMaterialOverride(records, object, material, originalMaterial = object.material) {
        const previousStyle = U3dOutline._setStyleMaterial(object, styleMaterials.get(object) ?? originalMaterial);
        records.push({object, material: originalMaterial, styleMaterial: previousStyle});
        object.material = material;
    }

    /**
     * 보조 렌더링에서 교체한 객체 재질과 스타일 연결을 원래 상태로 복원합니다.
     * 저장한 상태를 역순으로 복원하고 배열을 비웁니다.
     *
     * @param {Array<U3dOutlineMaterialState>} records 복원할 상태
     *
     * @ignore
     */
    static _restoreMaterialOverrides(records) {
        while (records.length) {
            const state = /** @type {U3dOutlineMaterialState} */(records.pop());
            state.object.material = state.material;
            U3dOutline._setStyleMaterial(state.object, state.styleMaterial);
        }
    }

    /**
     * 보조 렌더링 함수를 실행한 뒤 렌더러와 장면을 실행 전 상태로 복원합니다.
     * 렌더 타깃·뷰포트·배경 지우기 설정·장면의 임시 재질을 성공·실패 후 모두 복원합니다.
     *
     * @param {import('@union3d/core/URenderer').URenderer} renderer 현재 엔진 렌더러
     * @param {import('@union3d/core/UScene').UScene} scene 보조 그리기의 엔진 장면
     * @param {() => void} render 동기 보조 그리기
     *
     * @ignore
     */
    static _withRenderState(renderer, scene, render) {
        withOutlineRenderState(renderer, scene, render);
    }

    /**
     * 현재 도형의 형상과 표시 설정에 맞춰 외곽선을 다시 생성하거나 제거합니다.
     * 도형의 _createOutline 훅을 호출하는 형상 교체·표시 전환의 공통 진입점입니다.
     *
     * @ignore
     */
    _refresh() {
        // 외곽선을 지원하지 않는 U3dPoint, U3dLine 등은 제외
        if (!this.#owner._supportsOutline()) return;

        // 기존 데이터 있으면 제거
        this._dispose();
        if (!this.#owner.outline || this.#owner._disposed) return;

        this._targetMesh ??= /** @type {import('@union3d/core/mesh/UMesh').UMesh} */(this.#owner);
        const targetMesh = /** @type {UGeometryOutlineTarget} */(this._targetMesh);

        // 외곽선 그릴 대상 geometry / material 추출
        const geometry = targetMesh.geometry;
        if (!geometry?.getAttribute('position')?.count || typeof targetMesh.add !== 'function') return;
        const material = Array.isArray(targetMesh.material) ? targetMesh.material[0] : targetMesh.material;

        // 대상 도형의 외곽선 생성 훅을 호출
        // 도형이 재정의하지 않았으면 부모(U3dGeometry) 의 기본 구현을 사용
        const outline = this.#owner._createOutline(geometry, material, targetMesh);
        if (!outline) return;

        this._register(outline, this.#renderOrderOffset, targetMesh);
        // geometry 자식으로 외곽선 추가
        targetMesh.add(outline);
    }

    /**
     * 실제 렌더 본체와 상대 렌더 순서를 저장하고 도형의 생성 훅으로 외곽선을 갱신합니다.
     *
     * @param {UGeometryOutlineTarget} [targetMesh] 실제 엔진 렌더 메시. 별도 메시를 사용하는 도형만 지정합니다.
     * @param {number} [renderOrderOffset=0] 본체 renderOrder에 더할 값
     *
     * @ignore
     */
    _update(targetMesh, renderOrderOffset = 0) {
        if (!this.#owner._supportsOutline()) return;
        this._targetMesh = targetMesh ?? this._targetMesh ?? /** @type {import('@union3d/core/mesh/UMesh').UMesh} */(this.#owner);
        this.#renderOrderOffset = renderOrderOffset;
        // 외곽선 갱신
        this._refresh();
    }


    /**
     * 현재 외곽선을 도형에서 제거하고 외곽선이 소유한 형상과 재질을 해제합니다.
     * 본체·공유 텍스처·사용자 자식은 보존합니다.
     *
     * @ignore
     */
    _dispose() {
        const owner = /** @type {any} */(this.#owner);
        const outline = owner._outline;
        owner._outline = undefined;
        if (!outline) return;
        outline.removeFromParent();
        outline.geometry.dispose();
        outline.material.dispose();
    }

    /**
     * 도형의 유일한 외곽선을 등록하고 기존 외곽선이 다르면 제거·해제합니다.
     * 도형의 변환·렌더 순서와 보조 렌더링을 연결합니다.
     * 외곽선의 렌더 순서를 도형의 현재 값에 연결합니다.
     * 렌더 목록을 만들 때부터 적용되므로 부모 값을 직접 바꿔도 다음 정렬에 반영됩니다.
     *
     * @param {import('three').Object3D} outline 외곽선 객체
     * @param {number} [renderOrderOffset=0] 본체 renderOrder에 더할 값
     * @param {UGeometryOutlineTarget} [owner] 외곽선을 포함하는 엔진 렌더 객체
     *
     * @ignore
     */
    _register(outline, renderOrderOffset = 0, owner = /** @type {import('@union3d/core/mesh/UMesh').UMesh} */(this.#owner)) {
        if (this.#owner._outline !== outline) this._dispose();
        // 선택 하이라이트는 이 보조 메시를 제외하고 도형 본체의 경계를 사용합니다.
        /** @type {import('three').Object3D & {isOutline: boolean}} */(outline).isOutline = true;
        outline.userData._u3dGeometryOutline = true;

        if (owners.get(outline) !== this) {
            owners.set(outline, this);
            const mesh = /** @type {import('three').Mesh} */(outline);
            colorMaterials.set(outline, mesh.material);
            const geometry = mesh.geometry;
            const release = () => {
                owners.delete(outline);
                colorMaterials.delete(outline);
                for (const child of outline.children) colorMaterials.delete(child);
                geometry.removeEventListener('dispose', release);
            };
            geometry.addEventListener('dispose', release);
        }
        // 외곽선 투명도 설정
        this._applyOpacity(outline);
        // 지도 엔진은 본체 행렬만 수동 갱신할 수 있습니다. 렌더 직전 콜백보다 앞선
        // 프러스텀 판정에서도 새 외곽선이 부모의 최신 월드 변환을 사용하게 연결합니다.
        const worldMatrix = new THREE.Matrix4();
        Object.defineProperty(outline, 'matrixWorld', {
            configurable: true,
            enumerable: true,
            get: () => {
                if (outline.matrixAutoUpdate) outline.updateMatrix();
                return worldMatrix.multiplyMatrices(owner.matrixWorld, outline.matrix);
            },
            set: value => { worldMatrix.copy(value); }
        });
        Object.defineProperty(outline, 'renderOrder', {
            configurable: true,
            enumerable: true,
            get: () => owner.renderOrder + renderOrderOffset,
            set: (value) => { renderOrderOffset = value - owner.renderOrder; }
        });
        bindOutlineNormalMaterial(/** @type {import('three').Mesh} */(outline));
        bindOutlineOpaqueDepth(/** @type {import('three').Mesh} */(outline));
        bindOutlineViewportCulling(/** @type {import('three').Mesh} */(outline), owner);
        for (const child of outline.children) {
            if (child.userData._u3dGeometryOutlineDepthOnly) colorMaterials.set(child, /** @type {import('three').Mesh} */(outline).material);
        }
        this.#owner._outline = outline;
    }


    /**
     * 도형의 외곽선 불투명도를 재질에 반영하고 투명 처리와 표시 여부를 갱신합니다.
     *
     * @param {import('three').Object3D} outline 소유한 외곽선 객체
     */
    _applyOpacity(outline) {
        const object = /** @type {import('three').Mesh} */(outline);
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
            material.opacity = this.#owner.getLineOpacity();
            material.transparent = this.#owner.getLineOpacity() < 1;
            material.visible = this.#owner.getLineOpacity() > 0;
            const uniforms = /** @type {import('three').ShaderMaterial} */(material).uniforms;
            if (uniforms?.opacity) uniforms.opacity.value = this.#owner.getLineOpacity();
            if (uniforms?.uOpacity) uniforms.uOpacity.value = this.#owner.getLineOpacity();
            material.needsUpdate = true;
        }
    }
}
