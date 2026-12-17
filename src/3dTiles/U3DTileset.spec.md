# U3DTileset 명세

> 상태: 구현 관찰 초안

## 1. 개요

모델 타일 레이어가 읽은 tileset JSON을 탐색 가능한 트리로 구성한다. 생성 시 최상위 컨테이너를 만들고 외부 JSON이 로드되면 참조 노드를 실제 데이터 루트로 교체한다.

## 3. 정규 자연어 수도코드

```spec
U3DTileset 클래스 정의

    static DEFAULT_UP: string = "Y"
        축이 지정되지 않은 타일셋의 glTF 상향 축이다.

    id: string
        최상위 컨테이너에 부여하는 고유 식별자다.
    refine: string = "ADD"
        컨테이너의 자식 표시 방식이다.
    type: string = "json"
        컨테이너의 형식이다.
    asset: object
        입력 자산 메타데이터다.
    properties: object | undefined
        입력 속성 정의다.
    geometricError: number
        입력 타일셋의 기하 오차다.
    extensionsUsed: Array<string> | undefined
        데이터에서 사용한 확장 이름이다.
    extensionsRequired: Array<string> | undefined
        데이터에서 요구하는 확장 이름이다.
    children: Array<object>
        파싱한 데이터 루트 목록이다.
    gltfUpAxis: string
        자산에서 읽거나 기본값을 적용한 상향 축이다.
    extensions: object | undefined
        루트 확장이 있을 때 등록된 해석기가 반환한 값이다.

    constructor(json: object, baseURL: string, registeredExtensions: object)
        역할: 입력 JSON을 보유하는 최상위 컨테이너를 초기화한다.
        의존:
            defined — 입력 유무 판정; 함수: {defined()}
            UDEF — 식별자 생성; 함수: {createUUID()}
        동작:
            json이 null 또는 undefined이면 어떤 인스턴스 필드도 초기화하지 않고 반환한다.
            컨테이너 식별자와 ADD, json 형식을 정하고 자산·속성·오차·확장 목록을 복사한다.
            빈 children을 만들고 asset.gltfUpAxis가 없으면 DEFAULT_UP을 선택한다.
            baseURL의 마지막 슬래시까지의 경로와 상향 축으로 parseTiles()를 호출하여 json.root를 연결한다.
            json.extensions가 있을 때에만 registeredExtensions.parseExtensions 결과를 extensions에 기록한다.

    parseTiles(tile: object, baseURL: string, parent: object, registeredExtensions: object, root: boolean, gltfUpAxis: string = U3DTileset.DEFAULT_UP, basePath: string = _getBasePath(baseURL)) -> void
        역할: 현재 노드와 자손의 배치·경계·콘텐츠 형식·탐색 상태를 초기화한다.
        의존:
            defined — 입력 유무 판정; 함수: {defined()}
            UDEF — 식별자와 초기 상태; 함수: {createUUID()}; 속성 읽기: {TILES_STATE}
            THREE — 로컬·누적 행렬 변환; 생성자: {Matrix4()}
            U3DTilesBoundingVolume — 노드 경계 생성; 생성자: {U3DTilesBoundingVolume()}
        동작:
            root가 지정되지 않으면 true를 사용한다. 로컬 transform 배열을 Matrix4로 바꾸고 부모 누적 행렬이 있으면 부모와 로컬 순으로 합성한다. 로컬이 없으면 부모 누적 행렬을 공유한다.
            box 경계는 누적 행렬을 전달해 변환하고, 다른 경계는 originBoundingValue에 원본을 보관하고 누적 행렬 인수 없이 구성한다.
            userData를 비우고 disposed를 false로 초기화하며 고유 id와 parent 및 gltfUpAxis를 연결한다.
            content.uri를 우선하고 기존 content.url을 uri로 복사한다. 주소에 포함된 알려진 형식 이름으로 type을 정하며 미지원 주소는 예외를 발생시킨다. 단일 주소가 없으면 contents 배열의 uri 또는 url로 각 파일 형식을 판정한다. 형식이 모두 같으면 그 형식을 사용하고 섞여 있으면 multiple로 표시한다. 단독 외부 JSON 배열은 content로 정규화한다. 렌더 콘텐츠 배열에 refine이 생략되면 실제 데이터 조상의 가장 가까운 명시값을 사용한다. 콘텐츠 주소와 배열이 모두 없으면 bound로 분류한다.
            기존 level은 유지하며 없으면 루트는 0, 루트 이외는 부모 level이 정의된 경우 부모 값에 1을 더하고 나머지는 0이다.
            root가 참이고 컨테이너에 children이 있으면 tile을 추가한다. baseURL에 basePath를 저장하고 complete를 _NONE, visible을 false로 설정한다.
            자식마다 같은 기준 경로와 상향 축을 전달해 parseTiles()로 재귀 초기화한다.

    extendTileset(tileset: object, relativeTile: object, baseURL: string, registeredExtensions: object) -> object
        역할: 외부 JSON 참조의 원래 부모 슬롯에 파싱한 새 루트를 넣고 반환한다.
        의존: defined — 부모와 자식 목록 판정; 함수: {defined()}
        동작:
            벡터 자산이 아니고 루트와 타일셋 기하 오차가 다르면 타일셋 값을 루트에 맞춘다.
            새 루트에 transform이 없으면 참조 타일의 변환이 있을 때 그 행렬 원소로 보완한다.
            외부 자산의 상향 축 또는 DEFAULT_UP과 새 기준 경로로 parseTiles()를 호출한다. 원래 부모를 전달하고 컨테이너에 추가하지 않는다.
            부모 자식 목록에서 참조 id가 일치하는 슬롯을 새 루트로 교체하고 isTileSet을 표시한다. originalTile과 replaceTile로 원본·교체 노드를 양방향 연결한다.
            일치하는 슬롯의 유무와 관계없이 tileset.root를 반환한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
