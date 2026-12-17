import {INTERNAL} from '@union3d/geometry/USpeedModelVolumeTaskClient.internal';

/** 동일한 격자에서 연속으로 요청하는 입체 추출에 Worker를 재사용한다. */
export const createSpeedVolumeTaskClient = INTERNAL.createSpeedVolumeTaskClient;

/** 일회성 입체 추출이 끝나거나 취소되면 Worker를 해제한다. */
export const createSpeedVolumeTask = INTERNAL.createSpeedVolumeTask;
