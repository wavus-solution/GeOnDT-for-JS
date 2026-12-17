# UPhysicalFlow 명세

> 상태: 구현 관찰 초안

## 1. 개요

산사태와 물 흐름 분석에서 입자가 지형과 충돌하며 이동하는 과정을 워커에서 계산한다.

- 책임 범위: Ammo 물리 월드와 지형 생성, 구형 강체의 등록·제거, 시간 경과에 따른 위치 계산과 자원 정리.
- 주요 동작 방식: 지형 높이 표본을 정적 강체에 적용하고 입자를 ID별로 보관한다. 같은 반경의 입자는 충돌 형상을 공유한다. 갱신 시 제거 조건을 먼저 판정하고, 객체 형식 요청에는 휴면 진입 시점까지 좌표를 전달한 뒤 강체가 깨어나면 전송을 재개한다.
- 주요 사용처와 연계 대상: UAnalyPhysicalFlow가 보내는 요청에 따라 UWorker가 해당 정적 메서드를 호출한다. 화면 메시의 위치와 색상은 UAnalyPhysicalFlow가 반영한다.

## 3. 정규 자연어 수도코드

```spec
UPhysicalFlow 클래스 정의
    static Ammo: object | undefined = undefined
        직접 초기화한 라이브러리 참조다. 물리 연산은 워커 전역의 __GEONDT__.Ammo를 사용한다.
    static rootPath: string = ''
    static wasmPath: string = 'util/ammo'
    static _physicsWorld: btDiscreteDynamicsWorld | undefined = undefined
    static _groundBody: btRigidBody | undefined = undefined
    static #originX: number = 0
    static #originY: number = 0
        지형 중심의 월드 x·y 좌표다. 단정밀도 물리 연산에서 작은 이동량을 보존하기 위해 지형과 입자에 공통으로 적용한다.
    static _objectBody: Map<number, object> = 빈 Map
        입자 ID별 강체, 운동 상태, 반경과 공유 형상 참조, 마지막 전송 고도와 수명 판정용 시각, 휴면 전송 여부를 보관한다.
    static _transformAux1: btTransform | undefined = undefined
        강체 생성과 운동 상태 조회에 재사용하는 변환이다.
    static #spheres: Map<number, object> = 빈 Map
        반경별로 충돌 형상과 이를 사용하는 등록 입자 수를 보관한다.
    static #bodyVector: btVector3 | undefined = undefined
        강체의 시작 위치와 국소 관성 값을 순서대로 담는 임시 벡터다.
    static _maxParticleNum: number = 6000
    static _limitMinHeight: number = -10
    static _limitTime: number = 40000

    static setRootPath(url: string) -> void
        동작: rootPath에 url을 저장한다. Ammo 초기화 경로에는 이 값을 직접 사용하지 않는다.

    static setOption(option: object) -> void
        인터페이스: maxParticleNum은 입자 수 한도, limitMinHeight는 제거 기준 높이, limitTime은 수명(ms)이다.
        동작: 세 입력을 각각 _maxParticleNum, _limitMinHeight, _limitTime에 저장하며 falsy인 값은 각각 6000, -10, 40000으로 대체한다.

    static createAmmo(wasmUrl?: string) -> Promise<void>
        의존: __GEONDT__ — 워커의 물리 라이브러리 로딩과 공유; 함수: {Ammo()}; 속성 읽기: {Ammo, Ammo.isInit}; 속성 쓰기: {Ammo, Ammo.path, Ammo.isInit}
        동작:
            전역 Ammo.isInit이 truthy이면 정적 Ammo를 다시 대입하지 않고 값 없이 완료한다.
            그 외에는 전역 Ammo.path에 현재 wasmPath를 저장한다.
            wasmUrl이 truthy이면 이 주소를 반환하는 locateFile을 옵션으로 넘기고, 아니면 undefined로 Ammo를 호출한다.
            로딩 성공 시 전역 Ammo를 결과로 교체하고 isInit을 true로 설정한 뒤 정적 Ammo에 같은 참조를 저장하고 값 없이 완료한다.
            로딩 거절 또는 성공 콜백의 예외는 이유 없이 거절한다.

    static initPhysics(param: object = {}) -> Promise<void>
        의존:
            Ammo — 물리 월드와 중력 벡터 생성; 생성자: {new btDefaultCollisionConfiguration(), new btCollisionDispatcher(), new btDbvtBroadphase(), new btSequentialImpulseConstraintSolver(), new btDiscreteDynamicsWorld(), new btVector3()}
            btDiscreteDynamicsWorld — 중력 적용; 함수: {setGravity()}
        동작:
            param.gravity가 falsy이면 -12를 선택하고 그 외에는 입력값을 사용한다.
            param.wasmUrl로 물리 라이브러리 준비를 요청한다.
            준비된 뒤 _physicsWorld가 없을 때만 충돌 구성과 디스패처, 광역 충돌 검사기, 제약 해석기로 월드를 만들어 보관하고 중력을 (0, 0, 선택값)으로 설정한다.
            기존 월드는 중력을 다시 설정하지 않는다. 정상 처리 시 값 없이 완료하고 준비 거절과 후속 콜백 예외는 이유 없이 거절한다.

    static createTerrainShape(param: object) -> Promise<void>
        인터페이스: width와 depth는 평면 크기, resolution은 표본 간격, heightData는 행 우선 높이 배열, minHeight와 maxHeight는 높이 극값, centerX와 centerY는 중심 좌표다.
        의존:
            Ammo — 지형 표본 저장과 정적 강체 생성; 함수: {_malloc(), HEAPF32.set()}; 생성자: {new btHeightfieldTerrainShape(), new btVector3(), new btTransform(), new btDefaultMotionState(), new btRigidBodyConstructionInfo(), new btRigidBody()}
            btHeightfieldTerrainShape — 지형 크기와 충돌 여백 지정; 함수: {setLocalScaling(), setMargin()}
            btTransform — 강체 배치; 함수: {setIdentity(), setOrigin()}
            btDiscreteDynamicsWorld — 지형 등록; 함수: {addRigidBody()}
        동작:
            _physicsWorld가 없으면 물리 연산 설정 미준비를 나타내는 문자열로 거절한다.
            width / resolution과 depth / resolution을 각각 내림하여 열 수 maxX와 행 수 maxY를 정한다.
            어느 축이든 2 이상의 안전한 정수가 아니거나 heightData가 Float32Array의 인스턴스가 아니거나 그 길이가 maxX × maxY와 다르면 할당 전에 RangeError로 거절한다.
            heightData.byteLength만큼 바이트 할당을 요청한다. 반환 주소가 falsy이면 Error로 거절한다.
            바이트 주소를 Float32Array.BYTES_PER_ELEMENT로 나눈 위치부터 HEAPF32에 높이 표본 전체를 순서대로 복사한다.
            위 치수와 표본 주소, 높이 배율 1, 입력 극값, 위쪽 축 2(Z), PHY_FLOAT, 대각선 뒤집기 false로 높이 지형을 만든다.
            축별 배율은 (width / (maxX - 1), depth / (maxY - 1), 1), 여백은 0.05로 설정한다.
            지형 중심을 (0, 0, (maxHeight + minHeight) / 2 + 2)에 배치하고 질량과 국소 관성이 0인 지형 강체를 만든다.
            _groundBody에 강체를 저장하여 물리 월드에 등록한 뒤 centerX와 centerY를 #originX와 #originY에 보관한다.
            _transformAux1이 없으면 새로 만들고 값 없이 완료한다.
            생성 중 예외는 원래 이유로 거절하며 이미 등록된 자원을 되돌리지 않는다.

    static deleteObject(id: number) -> void
        의존:
            btDiscreteDynamicsWorld — 입자 분리; 함수: {removeRigidBody()}
            Ammo — 입자와 공유 형상 해제; 함수: {destroy()}
        동작:
            _objectBody에 id가 없으면 종료한다.
            해당 강체를 얻은 뒤 Map에서 항목을 지우고 월드가 있으면 강체를 분리한다.
            강체와 등록 당시의 운동 상태를 순서대로 해제한다.
            해당 형상의 사용 수를 하나 줄이고 0이 되면 #spheres에서 반경을 지우고 형상을 해제한다.

    static createBody(mass: number, margin: number, radius: number, posX: number, posY: number, posZ: number, particle?: object) -> btRigidBody
        인터페이스: particle은 동일한 여백을 사용하는 등록 입자에 운동 상태와 공유 형상 참조를 저장할 때 전달한다.
        의존:
            Ammo — 입자 형상과 강체 생성 및 임시 자원 해제; 생성자: {new btSphereShape(), new btVector3(), new btTransform(), new btDefaultMotionState(), new btRigidBodyConstructionInfo(), new btRigidBody()}; 함수: {destroy()}
            btSphereShape — 충돌 여백과 관성; 함수: {setMargin(), calculateLocalInertia()}
            btTransform — 시작 위치 설정; 함수: {setIdentity(), setOrigin()}
            btVector3 — 위치와 관성 계산용 임시 값 설정; 함수: {setValue()}
        동작:
            particle이 있고 #spheres에 radius가 있으면 해당 형상을 재사용한다. 그 외에는 radius의 구를 만들어 margin을 설정한다.
            #bodyVector와 _transformAux1은 각각 없을 때만 생성한다. 변환을 초기화하고 벡터에 (posX - #originX, posY - #originY, posZ)를 넣어 시작 위치를 정한다.
            이 변환으로 운동 상태를 생성한 뒤 같은 벡터를 영벡터로 초기화하고 mass에 따른 국소 관성을 계산한다.
            질량, 운동 상태, 형상과 관성으로 생성 정보를 만들고 강체를 생성한다.
            particle이 있으면 운동 상태와 공유 형상 항목을 입자에 보관하고, 새 형상은 #spheres에 등록한 뒤 사용 수를 하나 늘린다.
            강체를 반환한다. 생성 도중 예외가 발생하면 만든 강체·운동 상태·새 형상을 해제하고 예외를 전파한다. 성공과 실패 모두 생성 정보가 있으면 해제한다.

    static async generateObject(param: object) -> Promise<void>
        인터페이스: UAnalyPhysicalFlow의 배치 입력은 ID 목록 idArray(Float64Array)와 월드 좌표 배열 posArray(Float64Array)를 사용하며, 단일 입력은 id와 개별 월드 좌표를 사용한다.
        의존:
            CheckFloat16Array — 입자별 물리량을 선택하는 instanceof 기준; 상수: {CheckFloat16Array}
            btDiscreteDynamicsWorld — 입자 등록; 함수: {addRigidBody()}
        동작:
            radius가 undefined이면 1, mass가 undefined이면 선택한 radius × 5를 사용한다.
            _physicsWorld가 없으면 물리 연산 설정 미준비를 나타내는 문자열로 거절한다.
            idArray와 posArray가 모두 truthy이면 idArray 길이만큼 각 ID와 posArray의 연속된 x, y, z 세 값을 선택한다.
                mass와 radius는 각각 CheckFloat16Array의 인스턴스이면 해당 인덱스 값을, 아니면 입력값 자체를 사용한다.
            그 외에는 단일 id와 posX, posY, posZ에 mass와 radius를 그대로 사용한다.
            선택한 입자마다 ID와 반경을 저장하고 sleeping을 false로 설정한 뒤 이 항목을 전달해 여백 0.05의 강체를 만든다.
            같은 ID가 이미 있으면 기존 강체를 제거한다. 새 항목을 _objectBody에 저장한 뒤 월드에 강체를 등록한다.
            등록 후 값 없이 완료한다. 월드 등록 실패 시 해당 항목을 제거하고 거절하며 앞서 등록에 성공한 다른 입자는 유지한다.

    static async removeObject(param: object) -> Promise<void>
        인터페이스: param.idArray는 제거할 ID의 Array<number> 또는 Float64Array다.
        동작:
            param이 null 또는 undefined이거나 idArray가 falsy이면 TypeError로 거절한다.
            목록을 순회하며 각 ID에 해당하는 강체를 제거한다.
            빈 목록을 포함하여 순회가 끝나면 값 없이 완료한다. 순회·삭제 중 예외가 발생하면 이후 처리를 중단하고 해당 이유로 거절한다.

    static async update(request: number | {delta: number, buffer?: ArrayBuffer}) -> Promise<{updateData: Float64Array, deleteData: Array<number>, sleepData: Array<number>, _transferables: Array<ArrayBuffer>} | undefined>
        인터페이스:
            숫자는 월드를 진행할 시간 delta(초)이며 전체 위치를 요청한다. 객체는 delta와 이전 응답에서 소유권을 돌려주는 선택적 buffer를 담으며 계속 휴면 중인 입자의 위치를 생략한다.
            updateData는 ID·월드 x·y·z 네 값씩 담은 유효 범위다. deleteData는 제거한 ID 목록이다.
            sleepData에는 이번에 휴면에 진입한 입자의 ID만 updateData에 나타나는 순서대로 담는다. 각 ID의 최종 좌표는 같은 응답의 updateData에 포함한다.
        의존:
            Worker API(performance) — 입자 수명 기준 시각; 함수: {now()}
            btDiscreteDynamicsWorld — 물리 연산; 함수: {stepSimulation()}
            btRigidBody — 활성 여부와 휴면 시 최종 변환 조회; 함수: {isActive(), getWorldTransform()}
            btMotionState — 월드 변환 조회; 함수: {getWorldTransform()}
            btTransform — 위치 조회; 함수: {getOrigin()}
            btVector3 — 좌표 추출; 함수: {x(), y(), z()}
        동작:
            시작 시 _objectBody가 비어 있으면 월드를 진행하지 않고 undefined로 완료한다.
            현재 시각을 한 번 읽고 휴면 입자를 포함해 Map 등록 순서대로 판정한다.
                현재 크기가 _maxParticleNum을 넘거나 마지막 고도가 _limitMinHeight보다 낮거나 startTime부터 경과한 밀리초가 _limitTime을 넘으면 제거한다. deleteData에 ID를 한 번 넣고 다음 입자로 넘어간다.
                startTime이 없으면 현재 시각을 기록한다. 예상 전송 수에는 숫자 요청이거나 직전 휴면을 통지하지 않은 입자를 센다. 아직 예상 수가 0이면 기존 휴면 입자도 현재 활성 상태일 때 센다.
            객체 요청에서 예상 수가 0이면 월드를 진행하지 않고 빈 위치·휴면·이전 버퍼 목록과 deleteData를 반환한다.
            나머지는 stepSimulation(delta, 10)으로 월드를 진행한다.
            입력 buffer가 네 개의 배정밀도 수 크기로 나누어떨어지는 ArrayBuffer이면 원소 개수를 용량으로 보고 그 외에는 0으로 본다.
            용량이 양수이고 예상 수의 네 배 이상이면 해당 버퍼를 재사용한다. 부족하면 기존 용량의 두 배와 예상 수의 네 배 중 큰 길이로 Float64Array를 만든다.
            남은 입자를 순서대로 처리한다.
                객체 요청에서 강체가 비활성이면 이미 휴면을 통지했을 때 건너뛴다. 처음 휴면에 들어갔으면 강체의 최종 변환을 읽고 sleepData에 ID를 넣는다.
                활성 강체와 숫자 요청은 운동 상태가 없으면 건너뛰고 있으면 _transformAux1에 월드 변환을 받는다.
                이번 휴면 통지 여부와 고도를 저장한다. 강체가 깨어나 공간이 부족하면 길이를 두 배로 늘리고 앞의 값을 복사한다.
                ID, x에 #originX를 더한 값, y에 #originY를 더한 값, z를 빈칸 없이 기록한다. 음수를 포함한 JavaScript 안전 정수 범위의 ID를 보존한다.
            사용량이 용량의 1/4 미만이면 사용한 길이로 버퍼를 줄인다. 그 외에는 같은 버퍼의 사용 범위만 updateData로 반환한다.
            updateData와 deleteData, sleepData 및 updateData.buffer만 담은 _transferables로 완료한다. UWorker가 _transferables를 분리하고 버퍼의 소유권을 메인 스레드로 넘긴다.
            물리 갱신과 결과 구성 중 발생한 예외는 원래 이유로 거절한다.

    static clear() -> Promise<void>
        의존:
            Ammo — 초기화 확인과 자원 해제; 속성 읽기: {isInit}; 함수: {destroy()}
            btDiscreteDynamicsWorld — 지형 분리; 함수: {removeRigidBody()}
            btRigidBody — 지형의 운동 상태 조회; 함수: {getMotionState()}
        동작:
            전역 Ammo.isInit이 falsy이면 상태를 유지하고 값 없이 완료한다.
            _transformAux1과 #bodyVector가 있으면 각각 해제하고 undefined로 바꾼다.
            등록된 ID마다 강체를 제거한 뒤 _objectBody를 비운다.
            _groundBody가 있으면 월드가 있을 때 분리하고 운동 상태와 지형 강체를 해제한 뒤 참조를 undefined로 바꾼다.
            #originX와 #originY를 각각 0으로 초기화한다.
            _physicsWorld가 있으면 해제하고 참조를 undefined로 바꾼다.
            정상 종료 시 값 없이 완료한다. 예외가 발생하면 이후 정리를 건너뛰고 해당 이유로 거절한다.
            정적 Ammo, 경로와 입자 제한 설정은 초기화하지 않는다.

    static dispose() -> Promise<void>
        동작: 물리 자원 정리를 요청하고 그 Promise를 반환한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
