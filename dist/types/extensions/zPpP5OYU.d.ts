/**
 * 시간·날짜·프레임 표시축을 독립 값으로 보관합니다.
 */
declare class UTimelineAxisVo {
    /**
     * @type {ReadonlyArray<string>}
     *
     * @ignore
     */
    static OPT_KEYS: ReadonlyArray<string>;
    /**
     * UTimelineAxisVo 클래스 생성자입니다. <br>
     * 일반 객체 또는 동일 VO의 값을 복사하여 기본 상태를 구성합니다.
     *
     * @param {UTimelineAxisVoCO | import('./UTimelineAxisVo.js').UTimelineAxisVo} [opt={}] 복사할 설정 원본입니다. <br>
     * 읽기 전용 원본입니다. <br>
     * 기본값은 빈 객체이며 null 불가
     */
    constructor(opt?: UTimelineAxisVoCO | UTimelineAxisVo);
    _mode: UTimelineAxisMode;
    _start: number;
    _end: number;
    _unit: string;
    _epoch: string | null;
    /**
     * 표시축 종류를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {UTimelineAxisMode} value 표시축 종류입니다.
     */
    set mode(value: UTimelineAxisMode);
    /**
     * 표시축 종류를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {UTimelineAxisMode} 표시축 종류입니다.
     */
    get mode(): UTimelineAxisMode;
    /**
     * 표시축 시작 위치를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {number} value 표시축 시작 위치입니다. <br>
     * 자료형 number입니다. <br>
     * 시간축은 기준 날짜부터 상대 초이고 프레임축은 0 기반 위치입니다. <br>
     * 유한 숫자이며 프레임축은 0입니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set start(value: number);
    /**
     * 표시축 시작 위치를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {number} 표시축 시작 위치입니다.
     */
    get start(): number;
    /**
     * 표시축 종료 위치를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {number} value 표시축 종료 위치입니다. <br>
     * 유한 숫자입니다. <br>
     * 시간축은 상대 초이고 프레임축은 마지막 0 기반 안전 정수 위치입니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set end(value: number);
    /**
     * 표시축 종료 위치를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {number} 표시축 종료 위치입니다.
     */
    get end(): number;
    /**
     * 표시축 단위를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {string} value 표시축 단위입니다. <br>
     * 프레임축은 frame입니다. <br>
     * A3F 원본 수치 시간 단위는 변경하지 않습니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set unit(value: string);
    /**
     * 표시축 단위를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {string} 표시축 단위입니다.
     */
    get unit(): string;
    /**
     * 표시 기준 날짜를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {string | null} value 표시 기준 날짜입니다. <br>
     * 자료형 string | null입니다. <br>
     * absoluteTime에서만 시간대가 있는 ISO 8601 날짜 문자열이며 나머지 축은 null입니다. <br>
     * 날짜 계산은 연결기와 View가 담당합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set epoch(value: string | null);
    /**
     * 표시 기준 날짜를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {string | null} 표시 기준 날짜입니다.
     */
    get epoch(): string | null;
}

/**
 * 현재 허용하는 재생·탐색 입력을 원시 boolean 값으로 전달합니다.
 */
declare class UTimelineCapabilitiesVo {
    /**
     * @type {ReadonlyArray<string>}
     *
     * @ignore
     */
    static OPT_KEYS: ReadonlyArray<string>;
    /**
     * UTimelineCapabilitiesVo 클래스 생성자입니다. <br>
     * 일반 객체 또는 동일 VO의 값을 복사하여 기본 상태를 구성합니다.
     *
     * @param {UTimelineCapabilitiesVoCO | import('./UTimelineCapabilitiesVo.js').UTimelineCapabilitiesVo} [opt={}] 복사할 설정 원본입니다. <br>
     * 읽기 전용 원본입니다. <br>
     * 기본값은 빈 객체이며 null 불가
     */
    constructor(opt?: UTimelineCapabilitiesVoCO | UTimelineCapabilitiesVo);
    _canPlay: boolean;
    _canPause: boolean;
    _canSeek: boolean;
    _canReverse: boolean;
    _canStep: boolean;
    _canChangeRate: boolean;
    /**
     * 재생 가능 여부를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {boolean} value 재생 가능 여부입니다. <br>
     * 자료형 boolean입니다. <br>
     * boolean 값이며 기본 false입니다. <br>
     * 현재 상태에서 허용하는 입력만 true로 전달합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set canPlay(value: boolean);
    /**
     * 재생 가능 여부를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {boolean} 재생 가능 여부입니다.
     */
    get canPlay(): boolean;
    /**
     * 일시정지 가능 여부를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {boolean} value 일시정지 가능 여부입니다. <br>
     * 자료형 boolean입니다. <br>
     * boolean 값이며 기본 false입니다. <br>
     * 현재 상태에서 허용하는 입력만 true로 전달합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set canPause(value: boolean);
    /**
     * 일시정지 가능 여부를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {boolean} 일시정지 가능 여부입니다.
     */
    get canPause(): boolean;
    /**
     * 탐색 가능 여부를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {boolean} value 탐색 가능 여부입니다. <br>
     * 자료형 boolean입니다. <br>
     * boolean 값이며 기본 false입니다. <br>
     * 현재 상태에서 허용하는 입력만 true로 전달합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set canSeek(value: boolean);
    /**
     * 탐색 가능 여부를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {boolean} 탐색 가능 여부입니다.
     */
    get canSeek(): boolean;
    /**
     * 역방향 가능 여부를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {boolean} value 역방향 가능 여부입니다. <br>
     * 자료형 boolean입니다. <br>
     * boolean 값이며 기본 false입니다. <br>
     * 현재 상태에서 허용하는 입력만 true로 전달합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set canReverse(value: boolean);
    /**
     * 역방향 가능 여부를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {boolean} 역방향 가능 여부입니다.
     */
    get canReverse(): boolean;
    /**
     * 이전·다음 이동 가능 여부를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {boolean} value 이전·다음 이동 가능 여부입니다. <br>
     * 자료형 boolean입니다. <br>
     * boolean 값이며 기본 false입니다. <br>
     * 현재 상태에서 허용하는 입력만 true로 전달합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set canStep(value: boolean);
    /**
     * 이전·다음 이동 가능 여부를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {boolean} 이전·다음 이동 가능 여부입니다.
     */
    get canStep(): boolean;
    /**
     * 배속 변경 가능 여부를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {boolean} value 배속 변경 가능 여부입니다. <br>
     * 자료형 boolean입니다. <br>
     * boolean 값이며 기본 false입니다. <br>
     * 현재 상태에서 허용하는 입력만 true로 전달합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set canChangeRate(value: boolean);
    /**
     * 배속 변경 가능 여부를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {boolean} 배속 변경 가능 여부입니다.
     */
    get canChangeRate(): boolean;
}

/**
 * 자료 식별·시간축·요청 위치와 실제 표시 완료 위치·재생 상태를 독립 사본으로 전달합니다.
 */
declare class UTimelineStateVo {
    /**
     * @type {ReadonlyArray<string>}
     *
     * @ignore
     */
    static OPT_KEYS: ReadonlyArray<string>;
    /**
     * UTimelineStateVo 클래스 생성자입니다. <br>
     * 일반 객체 또는 동일 VO의 값을 복사하여 기본 상태를 구성합니다.
     *
     * @param {UTimelineStateVoCO | import('./UTimelineStateVo.js').UTimelineStateVo} [opt={}] 복사할 설정 원본입니다. <br>
     * 읽기 전용 원본입니다. <br>
     * 기본값은 빈 객체이며 null 불가
     */
    constructor(opt?: UTimelineStateVoCO | UTimelineStateVo);
    _axis: UTimelineAxisVo;
    _sourceKey: string | null;
    _revision: number;
    _requestedPosition: number | null;
    _displayedPosition: number | null;
    _playing: boolean;
    _playbackRate: number;
    _status: UTimelineStatus;
    _capabilities: UTimelineCapabilitiesVo;
    _errorMessage: string | null;
    /**
     * 표시축 사본을 독립 사본으로 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {UTimelineAxisVoCO | import('./UTimelineAxisVo.js').UTimelineAxisVo} value 표시축 사본입니다. <br>
     * 자료형 UTimelineAxisVoCO | UTimelineAxisVo입니다. <br>
     * UTimelineAxisVo 또는 생성 옵션이며 null을 허용하지 않습니다. <br>
     * 입력과 getter 반환값을 중첩 복사합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set axis(value: UTimelineAxisVoCO | UTimelineAxisVo);
    /**
     * 표시축 사본을 중첩 복사하여 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {import('./UTimelineAxisVo.js').UTimelineAxisVo} 표시축 사본입니다.
     */
    get axis(): UTimelineAxisVo;
    /**
     * 현재 자료 식별 키를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {string | null} value 현재 자료 식별 키입니다. <br>
     * 자료형 string | null입니다. <br>
     * 비어 있지 않은 string 또는 자료 미연결 null입니다. <br>
     * 자료 교체를 구분하고 엔진 자원을 보관하지 않습니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set sourceKey(value: string | null);
    /**
     * 현재 자료 식별 키를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {string | null} 현재 자료 식별 키입니다.
     */
    get sourceKey(): string | null;
    /**
     * 상태 세대를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {number} value 상태 세대입니다. <br>
     * 자료형 number입니다. <br>
     * 0 이상 안전 정수이며 같은 자료의 상태 순서를 구분합니다. <br>
     * 증가 정책은 연결기가 담당합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set revision(value: number);
    /**
     * 상태 세대를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {number} 상태 세대입니다.
     */
    get revision(): number;
    /**
     * 요청한 표시축 위치를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {number | null} value 요청한 표시축 위치입니다. <br>
     * 자료형 number | null입니다. <br>
     * axis 범위의 유한 숫자 또는 준비 전 null입니다. <br>
     * 프레임축 재생 커서는 소수 위치도 허용합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set requestedPosition(value: number | null);
    /**
     * 요청한 표시축 위치를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {number | null} 요청한 표시축 위치입니다.
     */
    get requestedPosition(): number | null;
    /**
     * 실제 적용한 표시축 위치를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {number | null} value 실제 적용한 표시축 위치입니다. <br>
     * 자료형 number | null입니다. <br>
     * axis 범위의 유한 숫자 또는 아직 표시되지 않은 null입니다. <br>
     * 프레임축은 0 기반 안전 정수 목록 위치입니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set displayedPosition(value: number | null);
    /**
     * 실제 적용한 표시축 위치를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {number | null} 실제 적용한 표시축 위치입니다.
     */
    get displayedPosition(): number | null;
    /**
     * 재생 의도를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {boolean} value 재생 의도입니다.
     */
    set playing(value: boolean);
    /**
     * 재생 의도를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {boolean} 재생 의도입니다.
     */
    get playing(): boolean;
    /**
     * 재생 배속을 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {number} value 재생 배속입니다. <br>
     * 자료형 number입니다. <br>
     * 유한 number이며 음수는 역방향
     */
    set playbackRate(value: number);
    /**
     * 재생 배속을 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {number} 재생 배속입니다.
     */
    get playbackRate(): number;
    /**
     * 재생 처리 상태를 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {UTimelineStatus} value 재생 처리 상태입니다.
     */
    set status(value: UTimelineStatus);
    /**
     * 재생 처리 상태를 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {UTimelineStatus} 재생 처리 상태입니다.
     */
    get status(): UTimelineStatus;
    /**
     * 지원 입력 사본을 독립 사본으로 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {UTimelineCapabilitiesVoCO | import('./UTimelineCapabilitiesVo.js').UTimelineCapabilitiesVo} value 지원 입력 사본입니다. <br>
     * 자료형 UTimelineCapabilitiesVoCO | UTimelineCapabilitiesVo입니다. <br>
     * UTimelineCapabilitiesVo 또는 생성 옵션이며 null 불가입니다. <br>
     * 입력과 getter 반환값을 중첩 복사합니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set capabilities(value: UTimelineCapabilitiesVoCO | UTimelineCapabilitiesVo);
    /**
     * 지원 입력 사본을 중첩 복사하여 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {import('./UTimelineCapabilitiesVo.js').UTimelineCapabilitiesVo} 지원 입력 사본입니다.
     */
    get capabilities(): UTimelineCapabilitiesVo;
    /**
     * 화면용 오류 설명을 보관합니다. <br>
     * 의미 검증과 backend 적용은 포트 경계가 담당합니다.
     *
     * @param {string | null} value 화면용 오류 설명입니다. <br>
     * 자료형 string | null입니다. <br>
     * string 또는 오류 없음 null이며 Error·Clock·DOM 등 실행 자원을 포함하지 않습니다. <br>
     * 호출자 원본을 변경하거나 자원을 소유하지 않습니다.
     */
    set errorMessage(value: string | null);
    /**
     * 화면용 오류 설명을 반환합니다. <br>
     * 실행 상태는 변경하지 않습니다.
     *
     * @returns {string | null} 화면용 오류 설명입니다.
     */
    get errorMessage(): string | null;
}

declare global {
    /**
     * backend 상태 사본을 받는 동기 UI 구독자입니다.
     */
    type UTimelineStateListener = (state: UTimelineStateVo) => void;
    /**
     * 자신의 구독만 멱등적으로 해제합니다.
     */
    type UTimelineUnsubscribe = () => void;
    /**
     * 공통 UI와 Sequence/A3F 재생기를 연결하는 구조적 포트입니다.
     * Clock·RAF·프레임 로딩은 backend가 소유하고 View는 상태와 명령만 연결합니다.
     * 명령은 capability를 확인한 뒤 호출하며 동기 backend도 연결기에서 Promise<void>로 정규화합니다.
     */
    type UTimelinePlaybackPort = {
        /**
         * 독립 상태 사본을 동기로 반환합니다. Promise를 반환하지 않습니다.
         */
        getState: () => UTimelineStateVo;
        /**
         * 상태 구독자를 등록합니다. 해제 함수는 자기 구독만 제거하고 반복 호출을 허용합니다.
         */
        subscribe: (arg0: UTimelineStateListener) => UTimelineUnsubscribe;
        /**
         * capability가 허용할 때 재생을 요청합니다. 완료는 명령 처리 완료이며 전체 시퀀스 종료가 아닙니다.
         */
        play: () => Promise<void>;
        /**
         * 재생 의도를 멈춥니다. 이미 요청한 A3F 프레임은 완료될 수 있습니다.
         */
        pause: () => Promise<void>;
        /**
         * 현재 축 범위의 유한 위치를 탐색하고 적용 완료 시 이행합니다. 시간축은 상대 초, 프레임축 입력은 0 기반 정수 목록 위치이며 ID가 아닙니다.
         */
        seek: (arg0: number) => Promise<void>;
        /**
         * 0이 아닌 유한 배속을 지정합니다. 음수는 canReverse가 필요하고 0 입력은 UI에서 pause로 전달합니다. 원본 단위/초를 변경하지 않습니다.
         */
        setPlaybackRate: (arg0: number) => Promise<void>;
        /**
         * canStep=true일 때 필수입니다. 다음은 1, 이전은 -1이며 프레임 ID 증가량이 아닙니다.
         */
        step?: ((arg0: 1 | -1) => Promise<void>) | undefined;
    };
}

declare global {
    type UTimelineClock = {
        startTime: number;
        stopTime: number;
        currentTime: number;
        multiplier: number;
        shouldAnimate: boolean;
    };
    type UTimelineSeekEvent = {
        position?: number;
        detail?: {
            position: number;
        };
    };
    type UTimelineCommandEvent = {
        cancel: boolean;
    };
    type UTimelineCommandTicket = {
        source: number;
        command: number;
    };
    /**
     * 백엔드 재생 상태를 숫자로 표시하는 모델입니다. 자체 tick·RAF는 실행하지 않습니다.
     */
    type UTimelineClockViewModel = {
        /**
         * 표시 상태입니다.
         */
        clock: UTimelineClock;
        /**
         * 입력 배속입니다.
         */
        multiplier: number;
        /**
         * 입력 재생 의도입니다.
         */
        shouldAnimate: boolean;
        /**
         * 포트 상태를 입력 요소에 다시 표시합니다.
         */
        synchronize: () => void;
        /**
         * 소유 표시 연결을 해제합니다.
         */
        destroy: () => void;
    };
    type UTimelineAnimationViewModel = {
        /**
         * 날짜 또는 축 이름 포맷터입니다.
         */
        dateFormatter: (arg0: number) => string;
        /**
         * 숫자 위치 포맷터입니다.
         */
        timeFormatter: (arg0: number) => string;
        /**
         * 현재 축의 날짜 또는 이름입니다.
         */
        dateLabel: string;
        /**
         * 현재 위치의 표시 문자열입니다.
         */
        timeLabel: string;
        /**
         * 입력 모델입니다.
         */
        clockViewModel: UTimelineClockViewModel;
        /**
         * 정방향 재생 명령입니다.
         */
        playForwardViewModel: {
            command: () => Promise<void>;
        };
        /**
         * 역방향 재생 명령입니다.
         */
        playReverseViewModel: {
            command: () => Promise<void>;
        };
        /**
         * 정지 명령입니다.
         */
        pauseViewModel: {
            command: () => Promise<void>;
        };
        /**
         * 문서 시간축을 유지하는 무동작 명령입니다.
         */
        playRealtimeViewModel: {
            command: () => void;
        };
    };
    type UTimelineAnimationWidget = {
        /**
         * 숫자 위치 표시 모델입니다.
         */
        viewModel: UTimelineAnimationViewModel;
        /**
         * 표시를 갱신합니다.
         */
        resize: () => void;
        /**
         * 소유 표시 연결만 해제합니다.
         */
        destroy: () => void;
        /**
         * 해제 여부입니다.
         */
        isDestroyed: () => boolean;
    };
    type UTimelineWidget = {
        /**
         * 눈금 포맷터입니다.
         */
        makeLabel: (arg0: number) => string;
        /**
         * 보이는 숫자 범위를 변경합니다.
         */
        zoomTo: (arg0: number, arg1: number) => void;
        /**
         * 눈금과 탐색 입력을 다시 표시합니다.
         */
        resize: () => void;
        /**
         * 현재 위치를 갱신합니다.
         */
        updateFromClock: () => void;
        /**
         * 탐색 이벤트를 연결합니다.
         */
        addEventListener: HTMLElement["addEventListener"];
        /**
         * 탐색 이벤트를 제거합니다.
         */
        removeEventListener: HTMLElement["removeEventListener"];
        /**
         * 소유 표시 연결만 해제합니다.
         */
        destroy: () => void;
        /**
         * 해제 여부입니다.
         */
        isDestroyed: () => boolean;
        /**
         * 표시 범위 시작입니다.
         */
        visibleStart: number;
        /**
         * 표시 범위 끝입니다.
         */
        visibleEnd: number;
    };
    type UTimelineViewCO = {
        /**
         * 재생 조작 요소를 넣을 빌린 컨테이너입니다.
         */
        animationContainer: HTMLElement;
        /**
         * 시간축 요소를 넣을 별도 컨테이너입니다.
         */
        timelineContainer: HTMLElement;
        /**
         * 상태·명령을 제공하는 포트입니다.
         */
        playbackPort: UTimelinePlaybackPort;
        /**
         * 선택한 숫자 표시 상태이며 기본 null입니다. 별도의 라이브러리 객체는 받지 않습니다.
         */
        borrowedClock?: UTimelineClock | null | undefined;
    };
    type UTimelineRuntime = {
        /**
         * 부착 여부입니다.
         */
        mounted: boolean;
        /**
         * 종료 여부입니다.
         */
        disposed: boolean;
        /**
         * 숫자 표시 상태입니다.
         */
        clock: UTimelineClock | null;
        /**
         * 입력 상태입니다.
         */
        clockViewModel: UTimelineClockViewModel | null;
        /**
         * 날짜·위치 포맷터입니다.
         */
        animationViewModel: UTimelineAnimationViewModel | null;
        /**
         * 재생 조작입니다.
         */
        animation: UTimelineAnimationWidget | null;
        /**
         * 시간축입니다.
         */
        timeline: UTimelineWidget | null;
        /**
         * 소유 조작 루트입니다.
         */
        animationHost: HTMLElement | null;
        /**
         * 소유 시간축 루트입니다.
         */
        timelineHost: HTMLElement | null;
        /**
         * 소유 크기 구독입니다.
         */
        resizeObserver: ResizeObserver | null;
        /**
         * 절대 시간 기준의 밀리초입니다.
         */
        epoch: number | null;
        /**
         * 독립 상태 사본입니다.
         */
        state: UTimelineStateVo | null;
        /**
         * 표시축 변경 키입니다.
         */
        axisKey: string | null;
        /**
         * 자료 세대입니다.
         */
        sourceGeneration: number;
        /**
         * 명령 세대입니다.
         */
        commandGeneration: number;
        /**
         * 포트 상태 표시 중 여부입니다.
         */
        syncing: boolean;
        /**
         * 입력 명령 대기 여부입니다.
         */
        queued: boolean;
        /**
         * 미완료 해제 함수입니다.
         */
        cleanups: Array<() => void>;
        /**
         * 마지막 현재 명령 오류입니다.
         */
        lastError: Error | null;
        /**
         * 탐색 수신자입니다.
         */
        seekListener: ((event: UTimelineSeekEvent) => void) | null;
        /**
         * 크기 수신자입니다.
         */
        resizeListener: (() => void) | null;
        /**
         * 이전 조회 계약의 비활성 해제 핸들이며 기본 null입니다.
         */
        removeRealtimeBlock: (() => void) | null;
    };
}

declare global {
    /**
     *
     * 시간·날짜·프레임 표시축을 독립 값으로 보관합니다. 연결기가 원본 자료를 이 축에 대응시키고 공통 View가 눈금과 탐색 범위를 표시할 때 사용합니다. 시간 진행·날짜 변환·DOM·Clock 생성은 수행하지 않으며 의미 검증은 공통 포트 경계에서 수행합니다.
     */
    type UTimelineAxisMode = "relativeTime" | "absoluteTime" | "framePosition";
    type UTimelineAxisVoCO = {
        /**
         * 표시축 종류. relativeTime·absoluteTime·framePosition 중 하나이며 원본 시간 변환은 연결기가 담당합니다. 생략 시: 'relativeTime'.
         */
        mode?: UTimelineAxisMode | undefined;
        /**
         * 표시축 시작 위치. 시간축은 기준 날짜부터 상대 초이고 프레임축은 0 기반 위치입니다. 유한 숫자이며 프레임축은 0입니다. 생략 시: 0.
         */
        start?: number | undefined;
        /**
         * 표시축 종료 위치. 시작 이상인 유한 숫자입니다. 시간축은 상대 초이고 프레임축은 마지막 0 기반 안전 정수 위치입니다. 생략 시: 0.
         */
        end?: number | undefined;
        /**
         * 표시축 단위. 시간축은 second, 프레임축은 frame입니다. A3F 원본 수치 시간 단위는 변경하지 않습니다. 생략 시: 'second'.
         */
        unit?: string | undefined;
        /**
         * 표시 기준 날짜. absoluteTime에서만 시간대가 있는 ISO 8601 날짜 문자열이며 나머지 축은 null입니다. 날짜 계산은 연결기와 View가 담당합니다. 생략 시: null.
         */
        epoch?: string | null | undefined;
    };
}

declare global {
    /**
     * 현재 허용하는 재생·탐색 입력을 원시 boolean 값으로 전달합니다. Sequence/A3F 연결기가 상태와 지원 기능을 반영하여 구성하고 공통 View가 입력 활성화를 결정할 때 사용합니다. 명령 실행과 backend 자원 관리는 수행하지 않습니다.
     */
    type UTimelineCapabilitiesVoCO = {
        /**
         * 재생 가능 여부. boolean 값이며 기본 false입니다. 현재 상태에서 허용하는 입력만 true로 전달합니다. 생략 시: false.
         */
        canPlay?: boolean | undefined;
        /**
         * 일시정지 가능 여부. boolean 값이며 기본 false입니다. 현재 상태에서 허용하는 입력만 true로 전달합니다. 생략 시: false.
         */
        canPause?: boolean | undefined;
        /**
         * 탐색 가능 여부. boolean 값이며 기본 false입니다. 현재 상태에서 허용하는 입력만 true로 전달합니다. 생략 시: false.
         */
        canSeek?: boolean | undefined;
        /**
         * 역방향 가능 여부. boolean 값이며 기본 false입니다. 현재 상태에서 허용하는 입력만 true로 전달합니다. 생략 시: false.
         */
        canReverse?: boolean | undefined;
        /**
         * 이전·다음 이동 가능 여부. boolean 값이며 기본 false입니다. 현재 상태에서 허용하는 입력만 true로 전달합니다. 생략 시: false.
         */
        canStep?: boolean | undefined;
        /**
         * 배속 변경 가능 여부. boolean 값이며 기본 false입니다. 현재 상태에서 허용하는 입력만 true로 전달합니다. 생략 시: false.
         */
        canChangeRate?: boolean | undefined;
    };
}

declare global {
    /**
     *
     * 자료 식별·시간축·요청 위치와 실제 표시 완료 위치·재생 상태를 독립 사본으로 전달합니다. 연결기의 상태 조회와 구독에서 생성하여 공통 View에 전달하며 중첩 VO를 복사합니다. 비동기 로딩·재생·이벤트 발행·엔진 자원 관리는 수행하지 않습니다.
     */
    type UTimelineStatus = "idle" | "loading" | "ready" | "playing" | "paused" | "buffering" | "configuring" | "error" | "ended" | "disposed";
    type UTimelineStateVoCO = {
        /**
         * 표시축 사본. UTimelineAxisVo 또는 생성 옵션이며 null을 허용하지 않습니다. 입력과 getter 반환값을 중첩 복사합니다. 생략 시: new UTimelineAxisVo().
         */
        axis?: UTimelineAxisVo | UTimelineAxisVoCO | undefined;
        /**
         * 현재 자료 식별 키. 비어 있지 않은 string 또는 자료 미연결 null입니다. 자료 교체를 구분하고 엔진 자원을 보관하지 않습니다. 생략 시: null.
         */
        sourceKey?: string | null | undefined;
        /**
         * 상태 세대. 0 이상 안전 정수이며 같은 자료의 상태 순서를 구분합니다. 증가 정책은 연결기가 담당합니다. 생략 시: 0.
         */
        revision?: number | undefined;
        /**
         * 요청한 표시축 위치. axis 범위의 유한 숫자 또는 준비 전 null입니다. 프레임축 재생 커서는 소수 위치도 허용합니다. 생략 시: null.
         */
        requestedPosition?: number | null | undefined;
        /**
         * 실제 적용한 표시축 위치. axis 범위의 유한 숫자 또는 아직 표시되지 않은 null입니다. 프레임축은 0 기반 안전 정수 목록 위치입니다. 생략 시: null.
         */
        displayedPosition?: number | null | undefined;
        /**
         * 재생 의도. boolean이며 기본 false입니다. 버퍼링 중 true일 수 있으며 실제 프레임 적용 완료를 뜻하지 않습니다. 생략 시: false.
         */
        playing?: boolean | undefined;
        /**
         * 재생 배속. 유한 number이며 음수는 역방향, 0은 정지 상태를 표현합니다. 원본 시간량/실제 초 설정과 구분합니다. 생략 시: 1.
         */
        playbackRate?: number | undefined;
        /**
         * 재생 처리 상태. idle·loading·ready·playing·paused·buffering·configuring·error·ended·disposed 중 하나입니다. 생략 시: 'idle'.
         */
        status?: UTimelineStatus | undefined;
        /**
         * 지원 입력 사본. UTimelineCapabilitiesVo 또는 생성 옵션이며 null 불가입니다. 입력과 getter 반환값을 중첩 복사합니다. 생략 시: new UTimelineCapabilitiesVo().
         */
        capabilities?: UTimelineCapabilitiesVo | UTimelineCapabilitiesVoCO | undefined;
        /**
         * 화면용 오류 설명. string 또는 오류 없음 null이며 Error·Clock·DOM 등 실행 자원을 포함하지 않습니다. 생략 시: null.
         */
        errorMessage?: string | null | undefined;
    };
}

export { UTimelineAxisVo, UTimelineStateVo };

export type { UTimelineAnimationViewModel };
export type { UTimelineAnimationWidget };
export type { UTimelineAxisMode };
export type { UTimelineAxisVoCO };
export type { UTimelineCapabilitiesVo };
export type { UTimelineCapabilitiesVoCO };
export type { UTimelineClock };
export type { UTimelineClockViewModel };
export type { UTimelineCommandEvent };
export type { UTimelineCommandTicket };
export type { UTimelinePlaybackPort };
export type { UTimelineRuntime };
export type { UTimelineSeekEvent };
export type { UTimelineStateListener };
export type { UTimelineStateVoCO };
export type { UTimelineStatus };
export type { UTimelineUnsubscribe };
export type { UTimelineViewCO };
export type { UTimelineWidget };
