# U3dHeightXYZLayer 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

`U3dHeightXYZLayer`는 XYZ 또는 TMS 타일 주소로 UMF 고도 파일을 요청하고, 원시 고도 표본과 타일별 복원 메타데이터를 `U3dHeightLayer`의 지형 생성 흐름에 공급한다. 좌표 목록에 대해서는 필요한 타일을 재사용하거나 내려받아 보간 고도를 반환한다.

### 1.2 책임 범위

- XML 또는 생성자 설정으로 타일 크기, 표본 형식, 압축, 버전과 공간 범위를 초기화한다.
- 고도 배열과 그 복원 헤더가 원본과 일치할 때만 비공개 표면 법선을 재사용한다.
- 타일 URL을 만들고 고도 파일의 요청·취소·실패 대체·완료 상태를 관리한다.
- UMF 1.0 원시 배열과 UMF 2.0·2.1 헤더·페이로드를 해석한다.
- 활성 타일 캐시와 조회·분석용 LRU 캐시 사이에서 고도 배열과 타일 헤더를 관리한다.
- 좌표별 타일을 찾고 주변 네 표본을 보간하여 복원 고도를 반환한다.
- 책임 경계: 고도 배열을 지형 지오메트리에 반영하고 부모 타일 데이터를 분할하는 처리는 `U3dHeightLayer`와 `UHeightUtil`이 담당한다.

### 1.3 주요 동작 방식

초기화 시 XML을 사용하면 `tilemapresource.xml`의 전역 형식과 범위를 반영하고, 사용하지 않으면 생성자 설정으로 공간 범위를 계산한다. 타일 생성은 조회용 LRU 항목을 먼저 재사용하고 없으면 원격 요청을 수행한다. 좌표·분석 조회는 편집 준비 중인 호환 자료, LRU, 활성 타일 캐시, 원격 요청 순으로 값을 찾는다. UMF 2.0·2.1은 파일 헤더의 타일별 `scale`, `offset`, `noData`를 원시 표본과 함께 지형 적용 및 좌표 조회에 사용한다. 2.1은 레이어별로 고도 배열에 원본을 연결하여 복원 헤더와 기대 형식이 일치할 때 법선을 재사용한다. 요청이 실패하고 부모 타일이 있으면 부모 고도 생성 흐름으로 대체한다.

### 1.4 주요 사용처와 연계 대상

- `U3dLayer.setApp()`이 높이 타일 처리 콜백으로 `createHeight()`를 사용한다.
- `U3dHeightLayer`가 고도 지오메트리 적용, 부모 타일 대체와 공통 캐시를 제공한다.
- `UFileLoader`가 타일 파일을 비동기로 요청하고 취소한다.
- `CustomLand`가 지표면 편집의 토공량 분석에 필요한 원시 표본과 타일별 복원 헤더를 내부 연계 메서드로 요청한다.
- `UMercator`와 `UMathEngine`이 좌표별 타일 탐색과 URL 생성을 담당한다.

## 2. 요구사항과 품질 기준

### 2.0 편집 계산과 타일 완료

```spec
캐시와 원격 응답 모두 원본 기록 callback을 app._prepareTerrainTile(layer,tile,isCurrent,writeBase)에 전달하고 완료를 기다린다. 기존 geometry는 기준 표면 준비 후 원본과 편집을 같은 동기 구간에서 기록한다. 아직 연결되지 않은 새 geometry는 정점 배치를 얻기 위해 원본을 먼저 한 번 기록한다. 준비 중 요청 소유권 변경이나 폐기가 발생하면 이전 요청은 완료 결과를 쓰지 않는다. 편집 반영 뒤 changeHeight·활성 캐시·타일 상태·Promise를 완료하며 계산 실패를 NoData로 바꾸지 않는다.

조회용 캐시에서 찾거나 원격 응답을 해석한 원시 payload는 요청 소유자와 함께 임시 보관하여 편집 원본 조회에 먼저 제공한다. 이는 타일 로딩 완료와 구분한다. 편집 도중 다른 타일 때문에 LRU 항목이 제거되어도 같은 원본을 다시 다운로드하거나 자신의 완료를 기다리지 않게 하며, 요청 성공·실패·취소 시 자기 임시 항목만 제거한다.
```

### 2.1 기능 요구사항

```spec
UMF 2.0·2.1 고도 표본은 각 파일 헤더의 scale과 offset으로 복원해야 한다.
고도 배열과 그 배열을 해석하는 타일 헤더는 같은 타일 수명주기로 저장하고 제거해야 한다.
손상되거나 지원하지 않는 UMF 파일은 부분 캐시나 로딩 상태를 남기지 않고 실패해야 한다.
원격 타일을 구하지 못하고 부모 타일을 사용할 수 있으면 부모 고도 생성 결과로 비동기 작업을 완료해야 한다.
좌표 조회 보간은 타일 내부의 실제 소수 위치를 사용하고 NoData 표본을 유효한 0 높이로 취급하지 않아야 한다.
지표면 편집 분석은 UMF 1.x의 레이어 전역 복원값과 UMF 2.0·2.1의 타일별 복원 헤더를 각각 보존해야 한다.
```

### 2.2 성능 및 품질 요구사항

```spec
우선순위: 타일별 복원 정확성을 보존하면서 이미 해석한 타일 데이터의 재요청과 불필요한 복사를 줄인다.
제한 조건: 조회용 캐시는 설정된 용량을 넘는 오래된 타일을 제거하며 데이터와 헤더 중 하나만 남겨서는 안 된다.
검증 기준: UMF 1.0·2.0·2.1, 고도·법선 양자화 조합, XML·바이너리 형식 일치, 지원 표본 형식, NoData 사용 여부, 잘린 파일, 타일 크기 불일치와 보간 경계를 각각 확인한다.
```

## 3. 정규 자연어 수도코드

```spec
U3dHeightPendingPayload 타입 정의
    owner: function
        원시 payload를 임시 등록한 타일 요청의 취소 callback
    payload: U3dHeightTilePayload
        편집 준비에서 원본으로 읽을 해석 완료 데이터와 선택적 헤더

U3dHeightXYZLayer extends U3dHeightLayer 클래스 정의
    의존:
        U3dHeightLayer — 공통 고도 레이어 상태와 지형 적용 흐름 제공; 상속: {U3dHeightLayer}

    #dataCacheSize: number = 300
        좌표 조회용 LRU 캐시의 타일 수 기준값

    #dataCache: LRUCache | undefined
        원시 고도 배열과 타일별 복원 헤더를 하나의 항목으로 보관하는 조회용 캐시

    #pendingSourcePayloads: Map<string, U3dHeightPendingPayload> = 빈 Map
        편집 준비 중인 요청의 원시 payload. 로드 완료·활성 캐시 확정 전에 원본 조회로 재사용하며 자기 요청만 해제한다.

    #hasDeclaredUmfVersion: boolean = false
        XML에서 UMF 버전을 명시적으로 읽었는지 구분하는 값

    _needXml: boolean
        초기화할 때 tilemapresource.xml을 요청할지 여부

    _compress: boolean
        고도 파일 URL과 응답에 gzip 처리를 적용할지 여부

    _loader: UFileLoader
        고도 파일 요청과 취소를 담당하는 로더

    tms_: boolean = true
        생성 시 TMS 사용 상태로 기록하며 외부에서 조회할 수 있다.

    static Retry: number = 5
        외부에서 조회할 수 있는 재시도 기준값이며 현재 클래스 내부에서는 사용하지 않는다.

    constructor(option: U3dHeightXYZLayerCO)
        역할: XYZ 고도 레이어 설정, 로더와 조회용 캐시를 초기화한다.
        의존:
            U3dHeightLayer — 공통 레이어 초기화; 함수: {constructor()}
            defaultValue — 선택 설정의 기본값 선택; 함수: {defaultValue()}
            Guid — 이름 기본값 생성; 함수: {Guid()}
            THREE.Box3 — 공간 범위 객체 생성; 생성자: {new THREE.Box3()}
            UFileLoader — ArrayBuffer 로더 생성과 응답 형식 설정; 생성자: {new UFileLoader()}; 함수: {setResponseType()}
            LRUCache — 조회용 타일 캐시 생성; 생성자: {new LRUCache()}
        동작:
            상위 생성자에 option을 전달하고 URL, 타일 형식, 스커트, 프록시와 공간 설정을 기본값과 함께 저장한다.
            option.name은 공개 타입에서 필수 문자열이지만 런타임은 null·undefined이면 Guid()를 기본 이름으로 선택한다.
            ArrayBuffer 응답 로더를 생성한다.
            데이터와 헤더를 함께 저장하는 조회용 타일 캐시를 생성한다.

    override dispose() -> Promise<boolean>
        역할: 상위 자원과 조회용·활성 고도 캐시 참조를 정리한다.
        의존:
            U3dHeightLayer — 상위 처분 직접 호출과 헤더 캐시 참조; 함수: {prototype.dispose.call()}; 속성 쓰기: {_headerCache}
            U3dLayer — 상속 데이터 캐시·수명 상태 정리; 속성 쓰기: {_cache, _disposed}
            LRUCache — 조회용 타일 항목 제거; 함수: {clear()}
        동작:
            상위 처분을 호출하고 그 반환값을 반환한다.
            상위 호출의 동기 예외 여부와 관계없이 finally에서 조회용 LRU를 비우고 참조를 undefined로 바꾼다.
            활성 데이터·헤더 캐시 참조를 끊고 _disposed를 true로 기록한다. 상위 Promise의 완료를 기다린 뒤 수행하는 정리는 아니다.

    override createHeight(tile: U3dQuadTile, opt: U3dHeightWorkOption) -> Promise<boolean>
        역할: 타일 고도 데이터를 캐시 또는 원격 파일에서 준비하고 지형에 적용한다.
        처리 기준:
            레이어 공간 밖이거나 상위 선행조건을 통과하지 못하면 false로 완료한다.
            번 레벨 또는 최대 레벨을 넘는 타일은 가능한 경우 부모 고도를 사용한다.
            조회용 캐시에 현재 XML 형식과 호환되는 타일 항목이 있으면 원격 요청 없이 데이터와 헤더를 적용한다.
            다운로드·파싱·요청 생성 실패는 부모가 있으면 대체하지만, 취소와 지오메트리 적용 실패는 부모 대체 없이 종료한다.
            취소는 현재 타일의 요청 callback만 제거하고 같은 URL의 다른 소비자가 없을 때만 네트워크 요청을 중단한다.
            요청으로 증가시킨 로딩 작업 수는 성공, 파싱 실패, 다운로드 실패, 취소와 타일 처분 경로에서 한 번만 감소시킨다.
            요청 생성의 동기 예외와 비동기 오류가 연달아 발생해도 오류 종결과 부모 대체는 한 번만 실행한다.
            부모 대체를 시작하면 같은 deferred의 완료 권한을 부모 생성 흐름에 넘긴다.
        의존:
            deferredPromise — 완료 객체 생성; 함수: {deferredPromise()}
            defined — 선택 상태 존재 판정; 함수: {defined()}
            U3dHeightLayer — 선행조건, 부모 대체와 지형 적용; 함수: {prototype.createHeight.call(), createParentHeight(), updateHeight(), changeHeight()}; 속성 읽기: {_headerCache, _burnLevels}
            U3dLayer — 타일 상태·로딩 수 관리; 함수: {setStateTile(), resetStateTile(), plusLoadingTile(), minusLoadingTile()}
            UDrawArg — 번 레벨 대체를 시작할 실제 레벨 경계 조회; 함수: {getPassLevel()}
            U3dApp — 요청 소유권을 보존한 기준 표면 준비와 원본 동기 기록; 함수: {_prepareTerrainTile()}
            UFileLoader — 비동기 타일 요청, 소비자별 취소와 요청 생성 실패 정리; 함수: {load(), getLoading(), deleteCallBack(), abort()}; 속성 읽기·삭제: {callbackMap}; 속성 삭제: {loading}
            UCache — 활성 데이터·헤더 캐시 조회·확정과 실패 항목 제거; 함수: {createKeyByTile(), get(), add(), has(), remove()}
            LRUCache — 조회용 원자적 타일 항목 조회와 적용 실패 항목 제거; 함수: {get(), delete()}
            UDEF — 타일 로딩·완료 상태와 소비자 식별자; 상수: {TILE_STATE.{_loading, _end}}; 정적 함수: {createUUID()}
            __GInfo__ — 활성 캐시 중복 요청 진단; 함수: {__GInfo__()}
            U3dLayer — 요청 정책·레이어 수명과 취소 등록 상태; 속성 읽기: {_app, _cache, _maxlevel, _isCache, _cancelTiles, _disposed}; 속성 쓰기·삭제: {_cancelTiles}
            THREE.Box3 — 레이어 범위와 타일 수평 경계의 교차 판정; 함수: {intersectsBox()}
            __UNION3D__.pako — 압축 응답 해제; 함수: {inflate()}
        동작:
            공간 교차와 상위 선행조건을 검사하고 실패하면 새 deferred를 false로 완료한다.
            opt.promise에 이 deferred를 기록한 뒤 실제 타일 레벨이 pass level을 넘고 번 레벨 목록에 있으면 부모 대체를 선택한다.
                부모가 없으면 false로 완료한다.
            실제 레벨이 _maxlevel을 넘으면 부모가 있을 때 대체하고 없으면 false로 완료한다.
            타일을 로딩 상태로 바꾸고 URL과 캐시 키를 만든 뒤 로딩 수를 증가시킨다.
            LRU 조회 전에 타일 키별 취소 callback을 등록한다. 이 등록이 자기 callback이고 취소되지 않았으며 레이어·타일이 모두 처분되지 않았을 때만 현재 요청으로 판정한다.
            조회용 항목을 현재 XML 버전·격자·고도·법선 형식과 대조하며 불일치 항목은 제거한다.
            조회용 캐시에 호환 타일 항목이 있으면 같은 payload를 자기 취소 callback과 함께 #pendingSourcePayloads에 등록한다. updateHeight를 원본 기록 callback으로 전달하여 앱의 편집 준비를 기다린다. 앱이 없으면 원본을 즉시 기록한다. 준비 뒤 현재 요청인지 확인하고 changeHeight 뒤 다시 확인한다. 둘 다 통과한 데이터와 헤더만 활성 캐시에 함께 복원하고 성공 종결한다.
            조회용 타일의 지형 반영이 실패해도 현재 요청이면 해당 조회용·활성 캐시 항목을 제거하고 로딩 수를 감소시킨 뒤 부모 대체 없이 오류로 거부한다. 현재 요청이 아니면 아래의 취소·무효 종결로 진행한다.
            LRU에 없을 때만 고유 요청 ID를 만들고 원격 파일을 요청한다. 성공 응답 진입 시 이미 종결됐으면 반환하고 현재 요청이 아니면 취소·무효 종결로 진행한다.
            성공 응답에서 _compress가 참이면 압축을 해제한다. 결과가 전체 ArrayBuffer이면 그대로 사용하고 TypedArray 등 view이면 유효 byteOffset·byteLength 범위만 새 버퍼로 복사한다.
            버전에 맞는 배열과 헤더로 변환한다.
            해석한 payload를 자기 취소 callback과 함께 #pendingSourcePayloads에 등록하여 편집의 원본 조회에 제공한다. 타일 로딩 완료는 아직 확정하지 않는다.
            변환 결과의 updateHeight를 원본 기록 callback으로 전달하여 앱의 편집 준비를 기다린다. 앱이 없으면 원본을 즉시 기록한다. 준비 뒤 현재 요청인지 확인하고 changeHeight 뒤 다시 확인한다. 둘 다 통과하고 _isCache가 참이면 데이터와 헤더를 조회용 캐시에 함께 반영한다.
            지형 적용에 성공하면 데이터·고도용 헤더 뷰를 활성 캐시에 저장한다.
            각 현재성 검사에서 무효이면 캐시·성공 상태를 확정하지 않고 취소·무효 종결로 진행한다. 사용자 callback이 시작한 새 요청의 상태·캐시를 이전 요청이 덮어쓰지 않도록 한다.
            성공하면 종결 표식을 기록하고 자기 취소 등록을 해제한 뒤 타일 완료 상태, 로딩 수 감소, true 결과를 순서대로 확정한다.
            요청 등록을 해제할 때 임시 payload의 owner가 자기 취소 callback과 같을 때만 해당 임시 항목을 제거한다. 성공·실패·취소 모두 이 정리를 거친다.
            취소·무효 종결은 자기 callback이 현재 등록인 경우에만 타일 상태와 취소 등록을 지우고, 자기 로딩 수를 한 번 줄인 뒤 반환 Promise를 false로 완료한다. 명시적 취소도 네트워크 통지보다 이 종결을 먼저 실행한다.
            원격 요청의 명시적 취소는 자기 callback을 로더에서 제거하고 같은 URL의 다른 유효 소비자가 없을 때만 다운로드를 중단한다. LRU 경로는 로더 요청 ID가 없으므로 네트워크 정리를 생략한다.
            늦은 성공·실패·취소 callback은 이미 종결되었으면 아무 동작도 하지 않는다.
            오류를 받을 때 현재 요청이 아니면 오류 대신 취소·무효 종결로 처리한다. 현재 요청이면 취소 등록과 로딩 수를 정리하고 메시지를 기록한다.
            현재 요청의 파싱·다운로드·요청 생성 실패는 부모가 있으면 대체하고, 없으면 상태 초기화 후 오류로 거부한다.
            명시적 취소의 후속 오류 callback은 이미 false로 완료한 결과를 바꾸지 않는다. 외부 로더가 직접 통지한 미취소 요청의 abort는 부모 대체 없이 오류로 거부한다.
            요청 객체 생성이 즉시 실패하면 UFileLoader에 먼저 등록된 현재 callback과 단독 URL 로딩 항목을 회수한다.
            지오메트리 반영 실패는 관련 활성 캐시를 제거하고 부모 대체 없이 오류로 완료한다.

    async _getHeightTilePayload(tileX: number, tileY: number, level: number, bounds?: Array<number>) -> Promise<U3dHeightTilePayload>
        역할: 좌표 조회와 지표면 분석이 공유할 타일 데이터와 복원 헤더를 준비한다.
        처리 기준:
            타일 인덱스와 레벨은 0 이상의 정수여야 한다.
            UMF 2.0 Uint16 활성 캐시는 같은 키의 헤더가 있을 때만 재사용한다.
            UMF 1.x의 2바이트 활성 캐시는 레이어 전역 복원값을 적용할 수 있으므로 헤더 없이 재사용한다.
        의존:
            UMercator — 재사용 좌표 변환기로 타일 경계 계산; 함수: {TileBounds()}
            defined — 캐시 적중 여부 판정; 함수: {defined()}
            U3dQuadTile — URL용 상대 레벨 계산; 정적 함수: {getStartLevel()}
            UDrawArg — 앱별 자료 시작 레벨 조회; 함수: {getDataLevel()}
            U3dLayer — 앱에 연결된 그리기 인자 조회; 속성 읽기: {_drawArg}
        동작:
            tileX·tileY·level이 0 이상의 정수가 아니면 RangeError로 거부한다.
            편집 대기 원본, 조회·분석용 LRU와 활성 지형 캐시에서 타일 데이터와 헤더 묶음을 찾는다.
            캐시에 없으면 전달받은 bounds 또는 직접 계산한 타일 경계의 중심으로 URL을 만든다. 상대 레벨은 level에서 drawArg.getDataLevel()을 빼며 drawArg·반환값이 없으면 getStartLevel()을 대신 사용한다. 레이어 설정에 따라 파일을 요청·파싱한다.
            성공한 원격 결과를 조회·분석용 LRU에 저장하고 반환한다.

    async getHeightAtPoints(points: Array<{x: number, y: number} & Partial<{level: number}>>, level: number = 15, printProgress?: boolean) -> Promise<Array<{x: number, y: number, z: number | string, level: number, errorMsg: string | undefined}>>
        역할: 각 좌표의 타일 고도를 조회하고 네 표본 보간 결과를 반환한다.
        처리 기준:
            빈 목록은 빈 배열을 반환한다.
            x 또는 y가 0이어도 유효한 좌표로 처리하며 유한수가 아닌 좌표만 건너뛴다.
            좌표별 level이 null 또는 undefined이면 함수 level을 사용한다. 함수 인수의 기본값은 15이며 명시적 0은 그대로 사용한다.
            타일 캐시 조회·원격 요청·파싱에 실패한 좌표는 z를 error로 기록하고 다음 좌표를 계속 처리한다. 이 예외 처리 밖에서 수행하는 좌표 변환·고도 보간이 예외를 던지면 전체 Promise를 거부한다.
            주변 표본이 모두 NoData이면 z에 TERRAIN_NO_DATA를 기록한다.
        의존:
            UMercator — 재사용 좌표 변환기로 타일 인덱스와 경계 계산; 함수: {MetersToTile(), TileBounds()}
            defined — 캐시 적중 여부 판정; 함수: {defined()}
            __GInfo__ — 진행률과 최종 처리 통계 출력; 함수: {__GInfo__()}
            UDEF — 유효 고도가 없는 결과값 제공; 상수: {TERRAIN_NO_DATA}
        동작:
            호출 중 같은 레벨의 직전 타일 내부에서는 해당 경계를 재사용한다. 경계 오차 범위 또는 다른 타일이면 좌표를 다시 변환하고 타일별 경계와 성공 자료를 재사용한다.
            아직 값이 없으면 캐시를 조회하고, 누락되면 이미 계산한 경계를 전달하여 원본을 준비한다. 실패는 보관하지 않는다.
            이 타일 준비가 실패하면 x·y·level, z='error'와 오류 메시지를 결과에 추가하고 다음 좌표로 넘어간다.
            계산 결과가 undefined이면 TERRAIN_NO_DATA를 사용하고 x·y·level·errorMsg와 함께 새 결과 항목을 기록한다.
            보간 결과를 추가하고 요청·캐시·오류 수와 선택적 진행률을 갱신한다.
            모든 좌표 결과를 반환한다.

    override initialize() -> void
        역할: 공통 초기화 후 XML 사용 여부에 따라 레이어 공간 범위를 준비한다.
        의존:
            U3dHeightLayer — 공통 초기화; 함수: {prototype.initialize.call()}
            U3dLayer — 초기화 완료·실패 통지; 함수: {_resolveReady(), _rejectReady()}
            Web API — XML 없는 초기화 완료 예약; 함수: {setTimeout()}
        동작:
            상위 초기화를 수행한다.
            XML이 필요하면 XML 읽기에 위임한다.
            XML이 필요하지 않으면 현재 BoundingBox로 공간 범위를 계산하고, 실패하면 초기화 Promise를 거절한다.
            XML 없는 공간 계산에 성공하면 1ms 타이머에 _resolveReady() 호출을 예약한다.

    getBoundingBox() -> THREE.Box3 | undefined
        동작: 계산된 레이어 Box3를 반환한다.

    isCache() -> boolean
        의존: U3dLayer — 상속 캐시 설정 조회; 속성 읽기: {_isCache}
        동작: _isCache를 반환한다.

    readXml(baseUrl?: string) -> void
        역할: 타일맵 XML을 요청하여 레이어 설정과 공간 범위를 초기화한다.
        인터페이스: onload의 this는 응답 XMLHttpRequest이며 레이어 수신자는 별도 closure로 유지한다.
        의존:
            Web API — XML 비동기 요청; 생성자: {new XMLHttpRequest()}; 함수: {overrideMimeType(), open(), send()}
            defined — 기본 URL과 구분자 판정; 함수: {defined()}
            U3dLayer — 초기화 완료·실패 통지 및 기존 완료 확인; 함수: {_resolveReady(), _rejectReady(), isReady()}; 속성 읽기: {_disposed}
            ULocalFileResources — 로컬 경로 판정 및 실제 요청 주소 결정; 정적 함수: {isDirectory(), resolveAsync(), resolve()}
        동작:
            레이어가 해제되었으면 요청을 시작하지 않고 응답·실패·비동기 주소 결정 뒤에도 해제 여부를 확인한다.
            baseUrl 또는 레이어 기본 URL로 tilemapresource.xml 주소를 만든다.
            로컬 디렉터리 경로는 비동기로 주소를 결정한 뒤 요청한다. 그 외에는 동기 주소 변환 후 요청하며 비동기 주소 결정 실패는 살아 있는 레이어의 초기화 실패로 전달한다.
            HTTP 상태가 정확히 200이면 XML 설정을 반영한다.
                parseXml이 true이면 공간 범위를 계산하며, 이 결과도 true일 때 _resolveReady()를 호출한다.
            XML 파싱·공간 계산, HTTP 상태 또는 네트워크 요청이 실패하면 초기화 Promise를 거절한다.
            이미 완료한 레이어의 XML 적용 예외는 로그에 남기고 완료 상태를 유지한다.
            onload의 XML 반영·공간 계산이 예외를 던지면 직접 잡아 레이어 reject에 전달한다. 별도 타일 요청의 실패 계약은 변경하지 않는다.

    parseXml(xml: XMLHttpRequest) -> boolean
        역할: 타일맵 XML의 검증된 설정을 레이어에 반영한다.
        의존:
            Web API — 응답 문자열의 XML 대체 파싱과 실패 진단; 생성자: {new DOMParser()}; 함수: {parseFromString(), console.info()}
            defined — XML 문서·대체 문자열 존재 판정; 함수: {defined()}
            U3dHeightLayer — 검증된 자료 버전·격자와 복원 설정 확정; 속성 쓰기: {_majorVersion, _minorVersion, _dataScale, _dataOffset}
        동작:
            responseXML이 없고 responseText가 있으면 DOMParser로 문자열을 파싱한다. 문서를 얻지 못하면 false를 반환한다.
            전체 검증 성공 뒤 _majorVersion·_minorVersion·#hasDeclaredUmfVersion과 _width·_height·_unitHeight를 반영한다.
            unitType이 null이 아니면 _unitType을 덮어쓴다. compress가 null이 아니면 _compress를 compress === 'true' 결과로 덮어쓴다.
            _dataScale·_dataOffset·_boundingBox를 저장한 뒤 true를 반환한다.
            대체 파싱·검증·상태 반영 중 예외가 발생하면 메시지를 출력하고 false를 반환한다.

    createUrl(tile: TileUrlParam) -> string
        역할: 타일 중심과 레벨을 파일 URL로 변환한다.
        의존:
            UMathEngine — XYZ 타일 URL 생성; 정적 함수: {createUrl()}
            U3dLayer — 상속 파일 확장자와 그리기 인자 조회; 속성 읽기: {_ext, _drawArg}
            U3dQuadTile — 타일 시작 레벨 조회; 정적 함수: {getStartLevel()}
            UDrawArg — 앱별 자료 시작 레벨 조회; 함수: {getDataLevel()}
            defined — 필수 URL 존재 확인; 함수: {defined()}
        동작:
            baseUrl이 정의되지 않으면 Error를 던진다.
            자료 시작 레벨은 drawArg.getDataLevel()을 사용하며 drawArg·반환값이 없으면 getStartLevel()을 사용한다. 중심 좌표·상대 레벨·URL·확장자·축 반전과 함께 URL 생성기에 전달하여 결과를 반환한다.

    override setApp(app: U3dApp) -> void
        역할: 앱을 연결하고 지형 분할·스커트 설정을 동기화한다.
        의존:
            U3dHeightLayer — 앱 연결과 분할 설정 반영; 함수: {prototype.setApp.call()}; 속성 쓰기: {_segVertex}
            U3dApp — 지형 분할값 조회; 함수: {getSegVertex()}; 속성 읽기: {_drawArg}
            UDrawArg — 스커트 사용 여부 조회; 함수: {getSkirt()}
        동작: 상위 앱 연결을 수행하고 앱의 분할값과 draw argument의 스커트 설정을 저장한다.

    override getMetaData() -> UMeta
        역할: 공통 메타데이터에 XYZ 고도 레이어 설정을 추가한다.
        의존: U3dHeightLayer — 공통 메타데이터 생성; 함수: {prototype.getMetaData.call()}
        동작: 상위 메타데이터에 축 반전, 프록시, 타일 형식과 XML 사용 설정을 추가하여 반환한다.

    #createTilePayload(source: ArrayBuffer | ArrayLike<number>) -> U3dHeightTilePayload
        역할: 원본 응답을 지형·조회에 전달할 타일 값으로 변환한다.
        동작:
    #getCachedTilePayload(tileKey: string) -> U3dHeightTilePayload | undefined
        역할: 준비 중인 원시 payload, 조회용 LRU와 활성 캐시에서 고도 표본 묶음을 찾는다.
        의존:
            LRUCache — 조회·비호환 항목 제거; 함수: {get(), delete()}
            U3dLayer — 활성 데이터 캐시 참조; 속성 읽기: {_cache}
            U3dHeightLayer — 활성 고도 복원 헤더; 속성 읽기: {_headerCache}
            UCache — 활성 배열·헤더 조회; 함수: {has(), get()}
        동작:
            같은 키의 편집 준비 중인 원본이 현재 형식과 호환되면 해당 자료를 우선 반환한다.
            LRU의 자료가 현재 형식과 호환되면 그대로 반환하고 불일치 항목이면 제거한다.
            활성 데이터가 없으면 undefined를 반환한다.
            활성 배열과 헤더 및 버전 명시 여부를 전달하여 재사용할 자료를 복원한다.
            복원한 자료가 있고 현재 형식과 호환되면 반환하고 그 외에는 undefined를 반환한다.

    #storeActiveTilePayload(tileKey: string, payload: U3dHeightTilePayload) -> void
        역할: 지형에 적용한 배열·고도 복원 헤더 뷰를 같은 타일 키로 보관한다.
        의존:
            U3dLayer — 활성 데이터 캐시 참조; 속성 읽기: {_cache}
            U3dHeightLayer — 고도 복원 헤더 캐시 참조; 속성 읽기: {_headerCache}
            UCache — 활성 값 저장과 구버전 헤더 제거; 함수: {add(), remove()}
        동작:
            데이터 또는 헤더 캐시가 없으면 Error를 던진다.
            배열은 같은 참조로 저장한다. 헤더가 있으면 얕은 복사본을 저장하고 없으면 기존 헤더를 제거한다.

    override _getSurfaceNormalSource(ioBuf: ArrayLike<number>, header: U3dHeightTileHeader | undefined) -> UTerrainNormalSource | undefined
        역할: 현재 고도 배열과 복원 헤더에 대응하는 표면 법선 읽기 함수를 제공한다.
        동작:
    #loadTilePayloadByUrl(sourceUrl: string) -> Promise<U3dHeightTilePayload>
        역할: 레이어의 압축·버전 설정으로 원격 고도 타일을 요청하고 해석한다.
        의존:
            UFileLoader — ArrayBuffer 요청; 함수: {load()}
            __GEONDT__.pako — 압축 응답 해제; 함수: {inflate()}
        동작:
            압축 설정이면 URL 확장자와 응답 압축 해제를 적용한다.
            _compress가 참이면 압축 해제 결과가 ArrayBuffer인지 확인하고, view이면 byteOffset·byteLength의 유효 범위만 새 버퍼로 복사한다.
            해제된 원본 응답을 버전에 맞는 타일 값으로 변환하여 완료하고, 요청·압축·파싱 오류는 거절한다.

    #putDataCache(tileKey: string, tilePayload: U3dHeightTilePayload) -> void
        역할: 데이터와 헤더가 묶인 타일 값을 조회용 LRU 캐시에 저장한다.
        처리 기준:
            #dataCacheSize는 배열 바이트 크기가 아니라 보관할 타일 개수로 적용한다.
            새 타일로 상한을 넘기기 전에 가장 오래 사용하지 않은 타일 전체를 제거한다.
        의존:
            LRUCache — 타일 개수·최근 사용 순서와 항목 수명주기 관리; 함수: {has(), length(), getLeastRecent(), delete(), put()}
            defined — 캐시·최장 미사용 항목·헤더 존재 판정; 함수: {defined()}
        동작:
            캐시가 없으면 무동작한다.
            새 키이며 항목 수가 #dataCacheSize 이상이면 가장 오래 사용하지 않은 항목 하나를 제거한다.
            원본 고도 자료를 항목의 payload에 같은 참조로 보관하고 캐시 항목 byteLength를 100000으로 기록한다. 원본 고도 자료의 byteLength는 변경하지 않는다.

    #computeRectangle() -> boolean
        역할: 입력 BoundingBox를 앱 좌표계의 레이어 범위와 Box3로 변환한다.
        처리 기준: 생성자 boundingbox의 선언은 Box3이지만 이 경로는 minx·miny·maxx·maxy 필드를 읽는다. [확인 Q-001]
        의존:
            defined — 필수 상태 존재 판정; 함수: {defined()}
            U3dMessage — 누락 설정 오류 기록; 정적 함수: {error()}
            UDrawArg — 지리 좌표를 월드 좌표(EPSG:3857)로 변환; 함수: {getGeographicToGoogle()}
            U3dLayer — 상속 draw argument와 결과 범위 연계; 속성 읽기: {_drawArg}; 속성 쓰기: {_rectangle, _rectangle3d}
            UMathEngine — UGeoRect 생성; 정적 함수: {createUGeoRect()}
            UDEF — 결과 범위의 좌표계 식별; 상수: {GOOGLE}
            THREE.Vector3 — Box3 경계점 생성; 생성자: {new THREE.Vector3()}
        동작:
            BoundingBox 또는 draw argument가 없으면 오류를 기록하고 false를 반환한다.
            최소·최대 좌표를 앱 좌표로 변환하여 2차원·3차원 레이어 범위와 Box3에 저장한다.
            계산을 완료하면 true를 반환한다.

getExactArrayBuffer(source: ArrayBuffer | ArrayBufferView) -> ArrayBuffer
    동작: ArrayBuffer이면 같은 참조를 반환한다. view이면 byteOffset·byteLength가 가리키는 유효 바이트만 새 Uint8Array에 복사하고 그 ArrayBuffer를 반환한다.

U3dHeightXYZFormatState 타입 정의
    _width, _height: number | undefined
        XML·파일 입력에 적용할 현재 격자 크기
    _unitHeight, _majorVersion, _minorVersion: number
        현재 표본 크기와 자료 버전
    _dataScale, _dataOffset: number
        XML에 생략된 복원 설정의 대체값

U3dHeightXYZParsedSettings 타입 정의
    parsedMajorVersion, parsedMinorVersion: number
        검증된 자료 버전
    hasDeclaredVersion: boolean
        XML에서 주·부 버전을 모두 명시했는지 여부
    parsedWidth, parsedHeight: number | undefined
        검증된 표본 격자
    parsedUnitHeight: number
        검증된 표본 크기
    unitType, compress: string | null
        선택적 표본 형식·압축 문자열이며 null은 현재 설정 유지
    parsedDataScale, parsedDataOffset: number
        검증된 복원 설정
    parsedBoundingBox: {minx: number, miny: number, maxx: number, maxy: number}
        검증된 입력 공간 범위

U3dHeightXYZSampleState 타입 정의
    _width, _height: number | undefined
        타일 헤더에 크기가 없을 때 적용할 표본 격자
    _dataScale, _dataOffset: number
        헤더에 복원값이 없을 때 적용할 배율과 오프셋

U3dHeightInflatedBuffer = ArrayBuffer | ArrayBufferView 타입 정의

U3dHeightTilePayload 부분 타입 명세
    이 명세에서 사용하는 필드:
        data: ArrayLike<number>
            읽기 전용으로 공유하는 원시 고도 표본
        header: U3dHeightTileHeader | undefined
            타일별 고도 복원 정보이며 헤더 없는 구버전은 undefined
        byteLength: number
            압축 해제 원본 전체 바이트 수이며 LRU 항목의 고정 계산 크기와 구분

U3dHeightTileCacheEntry 타입 정의
    payload: U3dHeightTilePayload
        같은 참조로 보관하는 고도 자료
    byteLength: number
        원본 바이트 길이와 별개인 LRU 용량 계산용 크기

U3dHeightXYZLayerCO_Content 타입 정의
    name, baseUrl, ext: string
        선언상 필수인 레이어 이름·자료 URL·확장자
    reverseX?, reverseY?, useproxy?: boolean
        축 반전·프록시 사용 설정이며 undefined이면 false
    proxyurl?: string = './proxy.jsp?url='
        프록시 사용 시 기본 URL 앞에 붙이는 문자열
    width?, height?: number = 64
        XML에서 덮어쓰기 전 표본 격자 기본값
    unitheight?: number = 4
        원시 표본 바이트 크기
    defaultheight?, defaultHeight?: number = 0
        런타임에서는 truthy인 defaultheight, defaultHeight, 0 순서로 선택한다.
    unitvec3?: number = 3
        벡터 단위 설정값
    unittype?: string = 'float'
        표본 형식 이름
    needXml?: boolean = true
        XML 초기화 요청 여부
    skirt?: boolean = true
        가장자리 스커트 사용 여부
    skirtheight?: number = 40
        스커트 높이 설정값
    pTileSearchBuffer?, pTileSubBuffer?: number = 1
        부모 타일 검색·분할 버퍼 설정값
    boundingbox?: Box3
        공개 선언의 입력 타입이며 범위 계산은 minx·miny·maxx·maxy 필드를 읽는다. [확인 Q-001]
    realmaxlevel?: number
        실제 최대 레벨 설정값

U3dHeightXYZLayerCO extends U3dHeightLayerCO 부분 타입 명세
    이 명세에서 사용하는 필드:
        U3dHeightXYZLayerCO_Content의 모든 필드
            기반 고도 레이어 옵션과 XYZ 고유 옵션의 교집합이며 각 필드 의미는 고유 옵션 타입에 기록한다.

TileUrlParam 타입 정의
    _centerX, _centerY: number
        타일 URL을 계산할 중심 좌표
    _level: number
        타일 시작 레벨에 상대적인 레벨
```

## 4. 공통 처리 기준과 제약

```spec
UMF 2.0 헤더는 magic 4바이트, 버전·헤더 크기·격자·표본 형식·플래그, scale·offset, noData와 표본 수 순서로 구성된다.
타일 생성에서 증가시킨 로딩 작업 수는 LRU 재사용·원격 요청의 성공, 실패, 취소와 타일 처분 종결 경로에서 한 번 감소해야 한다.
활성 고도 캐시의 UMF 2.x 데이터에는 같은 타일 키의 헤더가 함께 있어야 한다. 2.1은 원본과 배열·복원 헤더·기대 형식이 일치할 때 법선을 재사용한다.
XML을 사용하지 않는 레이어도 파일의 UMF2 magic을 우선 판별한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
