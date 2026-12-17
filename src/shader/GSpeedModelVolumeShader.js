import {INTERNAL} from '@union3d/shader/GSpeedModelVolumeShader.internal';

// 격자 조회와 셰이더가 같은 표본, 경계 판정과 불투명도 계산을 사용하도록 수치를 공유한다.
export const VSV_TRANSFER_BINS = 64;
export const PERTURBATION_BAND_NEUTRAL_DENSITY = 0.04;
export const PERTURBATION_BAND_COLOR_DENSITY = 22;
export const VSV_SECTION_CONTEXT_DENSITY = 5;
export const SURFACE_CURSOR_RADIUS_PIXELS = 30;
export const VSV_SHALLOW_COLOR_DENSITY = 36;
// 투영 좌표를 Float32 varying으로 전달할 때 생기는 경계 오차만 허용한다.
export const VOLUME_BOUNDARY_TOLERANCE = 0.000001;
export const CUBE_WALL_SIGNATURE_MIN = 1 - 1e-6;
export const SPEED_BAND_VALUE_TOLERANCE = 0.000001;
export const SPEED_VOLUME_DEPTH_BIAS = 0.000001;

// 모듈을 불러올 때 공통 수치를 한 번 전달해 고정 GLSL을 생성한다.
export const {
    SPEED_LEGEND_GLSL, SPEED_CURSOR_GLSL, GRID_GROUND_TEST,
    discardMissingValues, applyOpacity, applyComponentTint, applyCursor,
    applyShell, applyMissingFill, applySectionOverlap, applySectionPreview, applyDrawnCut,
    applyBand, applyVsvTransfer, declareGroundUniform, applyCutFace,
    applyCube, applySurfaceColor, applySurfaceCut, applyDepthBias, applyFillThickness
} = INTERNAL.createShader({
    VSV_TRANSFER_BINS, PERTURBATION_BAND_NEUTRAL_DENSITY, PERTURBATION_BAND_COLOR_DENSITY,
    VSV_SECTION_CONTEXT_DENSITY, SURFACE_CURSOR_RADIUS_PIXELS, VSV_SHALLOW_COLOR_DENSITY,
    VOLUME_BOUNDARY_TOLERANCE, CUBE_WALL_SIGNATURE_MIN, SPEED_BAND_VALUE_TOLERANCE, SPEED_VOLUME_DEPTH_BIAS
});
