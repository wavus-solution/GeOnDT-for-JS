# U3dOutline 명세

> 상태: 구현 관찰 초안

## 1. 개요

도형당 외곽선 렌더 객체는 최대 하나이며 `owner._outline`이 유일한 보관 참조다. 별도 등록 집합은 두지 않고 새 외곽선을 등록하면 기존 객체와 소유 자원을 교체한다. 보조 깊이 메시는 이 외곽선의 자식으로 관리한다.

**박스·사용자 도형·Loft는 추출 모서리의 실제 캡슐 튜브, 원판은 평면 띠, 완전 원형 원기둥은 토러스와 시점별 접선 캡슐, 파이프는 시점별 실루엣, 구는 반 두께 확장 곡면과 축소 실루엣 마스크를 사용한다.** 색상·깊이는 같은 렌더 형상을 사용한다. 실제 튜브는 공통 생성부의 두께·색상·실제 표면 깊이·좌표 출력·AO 제외·해제를 공유한다. 나머지 외곽선은 소유자가 제공한 법선 재질을 GeGTAOPass가 조회하며 구름 합성에 필요한 불투명 내부 깊이도 등록 시 연결한다.

| 도형  | 렌더 객체·재질 |
|---|---|
| 박스·사용자 도형·Loft | 공통 캡슐 단면을 모서리별로 재사용하는 `InstancedBufferGeometry` + 전용 `Mesh` |
| 원판·파이프  | 본체와 별도인 `BufferGeometry`와 전용 셰이더를 사용하는 `Mesh` |
| 원기둥 | 완전 원형 단면은 토러스·접선 캡슐, 부분 원호·저분할은 추출 모서리·시점별 접선 캡슐의 실제 `Mesh` |
| 구  | 본체 Geometry를 복제한 별도 `Mesh` + 전용 셰이더 |

- **원판:** 외곽선의 위치·깊이·법선을 원판 평면에 맞추고 안팎 경계의 AA를 직접 제어하기 위해 전용 평면 띠 `Mesh`를 사용한다.
- **파이프:** 굽은 경로의 단면별 실루엣을 공유 정점으로 연결하고, 본체 표면에 가려지는 안쪽 반 두께와 다른 관 구간에 의한 가림을 처리하기 위해 전용 `Mesh`를 사용한다.
- **박스·사용자 도형·Loft:** 기존 임계각으로 추출한 모서리를 실제 캡슐 튜브로 표시한다. 본체·지형 가림과 스타일은 공통 튜브 생성부를 사용하며 outlineTension으로 접합부의 둥글기를 조절한다.
- **원기둥:** 완전 원형 단면은 기존 원둘레·접선이 안쪽 경계가 되도록 닫힌 튜브를 바깥으로 배치한다. 부분 원호·저분할 단면은 기존 30도 추출 모서리와 원호 안의 시점별 접선을 중심으로 실제 캡슐 튜브를 배치한다. 두 경로 모두 실제 표면 깊이를 사용한다.
- **구:** 시점에 따라 바뀌는 곡면 경계의 안팎에 반 두께씩 표시하기 위해 본체를 복제한 `Mesh`를 확장하고, 축소 실루엣 마스크로 내부를 제외한다.

원판·파이프는 U3dLine을 경유하지 않고 전용 BufferGeometry·ShaderMaterial을 가진 Mesh로 생성한다. 공통 스타일·단위 갱신과 좌표 재질 수명은 전용 메시 생성부가 연결하고 AO·불투명 깊이·부모 변환은 공통 등록부를 따른다.

구의 외곽선은 확장한 구에서 축소 구의 실루엣 영역을 마스크로 제외해서, 가운데가 빈 테두리처럼 보이게 하는 방식을 사용한다.  
축소 마스크는 기존 렌더 타깃 또는 기본 캔버스에서 복사한 지형 깊이로 가림을 검사한다. 깊이 텍스처 크기를 유지하며 실제 색상 렌더 목록의 구 마스크 영역을 본체 draw 전에 한 번 복사한다. 객체·재질 콜백이 끝난 변환을 반영하며 구에 추가 렌더 콜백이 등록되어 이후 변환을 예측할 수 없으면 전체 뷰포트를 보관한다. 지형에 가린 마스크 영역은 테두리에서 제외하지 않으므로 본체 아래의 틈을 외곽선 색으로 메운다. 다른 도형의 외곽선 형상과 코너·내부 모서리 처리는 유지한다.

일반 외곽선은 실제 경계 중심에 lineWidth 전체를 표시하며 원판·구도 같은 중앙 정렬을 따른다. 실제 원통 튜브는 원둘레·접선을 안쪽 경계로 두고 바깥으로 전체 두께가 확장되는 외부 정렬을 따른다. 지정한 직경을 두 배로 바꾸거나 가시성에 따라 폭·투명도를 보간하지 않으며 본체 형상은 변경하지 않는다.

outlineTension은 0의 각진 접합부터 1의 기존 둥근 접합까지 모서리 튜브의 코너를 조절한다. 직선 튜브는 유지하고 1 미만일 때 같은 인스턴스 Mesh에 실제 접합 표면을 추가한다. 미터·픽셀의 반지름 환산과 실제 표면 깊이·AO 제외·좌표 출력은 같은 공통 생성부를 따른다. 원통의 매끄러운 원둘레·움직이는 접선과 원판·구·파이프의 곡면 실루엣은 유지한다.

## 3. 정규 자연어 수도코드

```spec
UGeometryOutlineTarget 타입 정의
    일반 도형의 UMesh 또는 별도 렌더 본체인 USpeedModelFilterMesh다.

U3dOutlineMaterialState 타입 정의
    object: Mesh는 임시 재질을 적용한 객체다.
    material: Material | Array<Material>은 복원할 원래 재질이다.
    styleMaterial: Material | Array<Material> | undefined는 이전 스타일 연결이다.

UOutlineTubeCornerNode 타입 정의
    position: Vector3는 로컬 꼭짓점이다.
    directions: Array<Vector3>는 꼭짓점에서 이웃으로 향하는 서로 다른 단위 방향이다.
    offset: number는 방향 텍스처의 시작 인덱스다.

UOutlineTubeCornerGraph 타입 정의
    nodes: Array<UOutlineTubeCornerNode>는 접합 표면을 추가할 꼭짓점이다.
    texture: DataTexture는 연결 방향을 보관하는 전용 텍스처다.
    size: Vector2는 텍스처 크기다.

U3dOutline 클래스 정의
    #owner: 도형
        외곽선의 스타일·생성 방법·수명을 관리하는 소유 도형이다. 실제 렌더 메시와 다를 수 있다.
    _targetMesh: UGeometryOutlineTarget | undefined
        외곽선을 추출할 geometry를 가지며 생성된 외곽선을 자식으로 포함하는 실제 렌더 메시다. 일반 도형은 #owner와 같고, 별도 메시를 사용하는 도형은 해당 메시를 저장한다.
    #renderOrderOffset: number = 0
        외곽선의 렌더 순서를 정할 때 본체 renderOrder에 더할 값이다.

    constructor(owner: 도형)
        동작: 도형을 보관한다. 외곽선을 미리 생성하지 않는다.

    static _getNormalMaterial(object: Object3D) -> Material | undefined
        동작: 소유자가 등록한 렌더 객체의 전용 법선 재질을 반환한다. 일반 선과 등록 해제 객체는 undefined다. 사용자 userData에 컨트롤러를 넣지 않고 WeakMap으로 소유자를 연결한다.

    static _getStyleMaterial(object: Object3D) -> Material | Array<Material> | undefined
        동작: 선택 마스크의 임시 교체 중에는 저장한 원본을, AO 법선·보조 깊이 객체에는 소유한 색상 재질을 반환한다. 일반 객체는 현재 재질을 반환한다. 깊이·밝기·대비의 uniform을 임시 출력 재질에 중복 주입하지 않는다.
    static _setStyleMaterial(object: Object3D, material: Material | Array<Material> | undefined) -> Material | Array<Material> | undefined
        동작: 임시 패스의 원본 스타일 재질을 저장하고 이전 연결을 반환한다. undefined는 연결을 해제한다. 호출자는 finally에서 이전 연결을 복원한다.

    static _pushMaterialOverride(records: Array<U3dOutlineMaterialState>, object: Mesh, material: Material | Array<Material>, originalMaterial: Material | Array<Material> = object.material) -> void
        동작: 객체·복원할 재질·이전 스타일 연결을 records에 쌓고 보조 재질로 바꾼다. 이미 연결한 색상 원본이 있으면 중첩 패스에서도 유지하고, 없으면 originalMaterial을 스타일 원본으로 연결한다.

    static _restoreMaterialOverrides(records: Array<U3dOutlineMaterialState>) -> void
        동작: records의 마지막 상태부터 객체의 재질과 이전 스타일 연결을 복원하고 목록을 비운다. 호출자는 성공·실패 모두 finally에서 복원한다.

    static _withRenderState(renderer: URenderer, scene: UScene, render: () -> void) -> void
        동작: 동기 보조 그리기를 실행하고 렌더 상태를 복원한다. [위임: withOutlineRenderState(renderer, scene, render)]

    _refresh() -> void
        의존:
            U3dGeometry(#owner) — 도형별 생성 훅과 지원 여부; 함수: {_supportsOutline(), _createOutline()}; 속성 읽기: {outline, _disposed}
            UMesh·USpeedModelFilterMesh — 실제 렌더 본체의 형상·첫 재질·자식 연결; 속성 읽기: {geometry, material}; 함수: {add()}
        동작:
            외곽선 미지원 도형은 종료한다.
            기존 주 외곽선을 해제한다. 표시가 꺼졌거나 소유 도형이 해제됐으면 종료한다.
            실제 렌더 본체가 아직 없으면 소유 도형을 저장한다. 현재 geometry에 position이 없거나 비어 있거나 본체의 add가 함수가 아니면 종료한다.
            본체 재질이 배열이면 첫 항목을 선택한다. 현재 형상·선택한 재질·실제 렌더 본체를 소유 도형의 _createOutline에 전달한다. 재질 부재의 처리와 생성 방식은 도형에 맡기며, 반환 객체가 없으면 종료한다.
            생성한 객체에 렌더 본체와 저장한 순서 차이를 연결하고 _outline에 보관하여 본체의 자식으로 추가한다.

    _update(targetMesh?: UGeometryOutlineTarget, renderOrderOffset: number = 0) -> void
        의존: U3dGeometry(#owner) — 외곽선 지원 판정; 함수: {_supportsOutline()}
        동작:
            외곽선 미지원 도형은 종료한다.
            targetMesh가 null 또는 undefined이면 기존 렌더 본체를 유지하며, 기존 본체도 없으면 소유 도형을 저장한다.
            #renderOrderOffset에 인수 값을 저장하고 현재 형상의 외곽선을 갱신한다. 표시 전환과 setGeometry 갱신도 이 본체·순서 차이를 사용한다.

    _register(outline: Object3D, renderOrderOffset: number = 0, owner: UGeometryOutlineTarget = this.#owner) -> void
        동작: owner._outline과 다른 객체면 기존 외곽선과 소유 자원을 제거·해제한다. 자동 외곽선 표식과 소유자를 등록하고 저장 투명도를 적용한다. matrixWorld는 실제 본체의 최신 월드 변환과 외곽선 로컬 변환을 따르고 renderOrder는 렌더 목록 수집 시점부터 본체의 현재 renderOrder+renderOrderOffset을 반환한다. 외곽선 renderOrder에 직접 대입하면 본체 기준 renderOrderOffset을 변경한다. 전용 법선 재질이 없으면 공통 AO 재질을 연결하고, 색상에 깊이를 쓰지 않는 셰이더 선에는 불투명 내부 깊이 그리기를 연결한다. 동일 객체의 반복 등록은 자원과 보조 재질을 유지한다. 등록을 마치면 owner._outline에 유일한 외곽선 객체를 보관한다. 형상 dispose에서는 소유자와 원본 색상 재질 조회를 제거한다.

    _applyOpacity(outline: Object3D) -> void
        동작: 소유 도형의 lineOpacity를 색상 재질과 해당 opacity uniform에 반영한다. 0이면 숨기며 일반 자식과 본체의 투명도를 바꾸지 않는다.
    _dispose() -> void
        동작: 기존 _outline 조회와 부모 연결을 제거한다. 소유한 메시 형상과 색상 재질을 해제하며 각 생성부의 해제 연결이 좌표·보조 재질을 반납한다. 공유 본체 형상과 사용자 자식은 해제하지 않는다.

```

## 4. 공통 처리 기준과 제약

```spec
외곽선 스타일·getOutlineObject·isOutline을 유지한다. 박스·사용자 도형·Loft·원판·파이프·원통은 전용 Mesh로 반환하며 U3dLine 전용 API는 제공하지 않는다. 컨트롤러 자체는 사용자 렌더 객체가 아니다.
외곽선의 생성·교체·스타일 변경·해제는 owner._outline 하나를 대상으로 하며, 원판·원기둥·코너 처리로 독립 외곽선 객체를 추가하지 않는다.
도형별 셰이더는 색상·좌표 패스에서 같은 경계를 사용한다. AO에 참여하는 외곽선 중 원판은 평면 법선을 직접 제공하고 나머지는 확장한 형상으로 공통 법선을 제공한다.
원판·파이프의 공통 단위 갱신은 메시별 재질 참조 배열을 재사용한다. 등록 뒤 법선 재질이 연결되거나 교체되는 경우를 반영하여 매 draw에서 현재 법선 재질 참조를 읽고 기존 단위 전환·프로그램 갱신 조건을 적용한다. [확인 Q-006]
법선 버퍼의 alpha는 GeGTAOPass 내부 합성 계약이다. AO에 기록되는 외곽선은 가림에 참여하더라도 장식 색상에 AO를 다시 곱하지 않으며 일반 본체의 AO는 유지한다. 실제 튜브는 AO 법선·깊이·색상 면제 마스크를 기록하지 않으므로 선 뒤 본체·지형의 AO가 합성되며 유색 선은 그 AO에 따라 어두워질 수 있다.
구름의 선행 합성과 불투명 외곽선 내부 깊이 계약은 소유권 이동으로 바꾸지 않는다.
외곽선과 보조 깊이는 Three.js의 기존 intersectsFrustum 경로에서 실제 렌더 부모가 받은 판정 결과를 공유한다. 스타일 소유자가 별도 객체인 경우에도 실제 부모에 연결한다. 부모 판정을 다시 실행하지 않으며 프레임별 상자 투영·코너 확장·재질 검사·렌더 목록 push 래핑은 하지 않는다. 제외된 외곽선은 형상 업로드 전부터 빠져 실루엣·경로 자료 계산과 업로드, 마스크·표면 기록과 draw를 생략한다. API setter의 본체 형상 갱신은 유지한다.
부모의 기본 경계를 그대로 따른다. 외곽선 두께나 외곽선 객체의 별도 변환을 확인하지 않으므로 본체가 시야 밖으로 판정되면 화면 가장자리에 남아 있던 외곽선도 생략된다. 가장자리 잘림을 허용한 정책이며 사용자 visible·본체 경계는 바꾸지 않는다.
긴 파이프의 기본 경계 구가 화면과 겹치면 실제 관이 화면 밖이어도 자식이 통과할 수 있다. 이 경우 이전 개별 외곽선 컬링보다 계산·업로드·그리기가 늘 수 있으며 이 손실도 허용한 단순 공유 정책이다. 본체 경계 정밀화는 추가하지 않는다.
장면 렌더 준비의 수집 순번과 실제 Frustum/FrustumArray 식별자를 함께 기록한다. 다른 카메라·렌더러·패스·layers에서 이전 결과를 쓰지 않는다. 부모 frustumCulled=false, 부모 layers 제외, 연결 뒤 사용자 판정 훅 교체 등 현재 부모 결과가 없으면 자식은 통과시키며 별도 경계를 계산하지 않는다.
부모 그룹의 장면 이동과 형상 해제를 추적하고 마지막 사용 해제에서 부모·자식·장면의 원래 훅과 속성을 복원한다. WebGLRenderer나 renderLists를 수정하지 않아 컨텍스트 복구 뒤에도 새 네이티브 판정을 그대로 공유한다.
화면 밖 형상 변경 dirty는 유지하며 재진입한 실제 렌더에서 실루엣·텍스처를 갱신한다. 파이프 표면 기록용 단면 경계와 기존 viewport 예산·LRU는 유지한다.
실제 원통 튜브는 기존 원둘레·접선을 안쪽 경계로 삼는 바깥 정렬이다. 원통의 바깥 법선에 따라 튜브 중심을 반지름만큼 이동하며 튜브 직경은 지정한 선폭을 유지한다. 표면은 본체·지형과 일반 깊이 검사로 가려지고 본체 안쪽에 별도 색상을 덧칠하지 않는다.
반지름 0인 끝의 추가 연결 관은 두 옆면 법선 사이의 짧은 호로 바깥으로 벌어진 둥근 끝을 잇는다. 기존 캡슐의 위치·반구와 단위별 반지름 계산은 유지하며 꼭짓점 연결에도 같은 실제 표면 깊이·AO 제외·선색 정책을 적용한다.
원통의 실제 튜브는 고정 인덱스의 닫힌 표면을 사용한다. 원둘레와 옆선의 겹침은 불투명 표면의 깊이로 처리하며 카메라 방향에 따라 면 전체의 알파·보정 깊이를 전환하지 않는다. 부분 원호·저분할은 기존 추출 모서리와 원호 안의 접선을 중심으로 공통 캡슐 튜브를 배치한다. U3dCylinder의 CylinderGeometry 이외 교체 형상도 1도 임계각의 기존 모서리를 공통 실제 튜브로 표시한다. 일반 메시의 LineSegments2 경로는 유지한다.
일반 메시 선분의 표면 깊이 뷰포트 위치·크기는 GL과 같이 소수 부분을 버린 정수로 사용한다. 실제 튜브의 픽셀 반지름도 정수 출력 높이와 DPR로 환산하며 원래 MSAA와 후처리 설정을 바꾸지 않는다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
