# UFileImporter

브라우저의 로컬 파일·폴더 묶음을 수집하고 분석하여 SDK 레이어로 생성하는 공용 기능이다.

## 공개 계약

- `GeOnDT.loader.UFileImporter`와 모듈의 `UFileImporter` named export는 같은 클래스다.
- `Directory.read()`와 `Directory.readDrop()`은 진입 파일 및 지연 조회할 폴더 권한을 반환한다.
- `Analysis.analyze()`는 원본 파일을 유지하면서 진입점, 보조 파일, 생성 후보와 오류를 분석한다.
- `Definition.inputRules()`는 생성 유형별 입력 지원 여부와 정규화 결과를 제공한다. `Definition.build()`는 같은 판정과 SDK 좌표계 검사를 사용하여 생성 정의를 만든다.
- `Display`는 파일 원본을 유지하는 표시 품질 설정을 제공한다. `Placement`는 배치, 유효한 경계 조회와 명시적인 범위 이동을 제공한다.
- `sourceTypes`는 SDK 생성에 필요한 형식 메타정보를 제공한다. 화면 폼의 필드 구성은 예제가 소유한다.
- `createLayerAdapters(BaseLayer, settings)`는 화면의 표시·해제 계약과 형식별 SDK 생성 알고리즘을 연결한다.
- 기본 클래스는 `union3D`, `app`, `name`, `info`, `options`와 표시·해제 상태를 보관하며 예제 `Layer`의 준비·표시·해제 계약을 따른다. TMS 상세 조회에는 `selectServer()`, 서버 기반 3D Tiles에는 추가로 정적 `readServerData()`가 필요하다. 직접 주소와 메타데이터를 제공하면 서버 조회 계약을 사용하지 않는다.
- 공개 통합예제의 Height·TMS·U3F·3D Tiles는 `Layer`를 직접 상속하고 `constructor → create → show` 순서로 구성한다. 각 `create()`에서 옵션을 구성하고 SDK를 직접 호출한다. 생성 회차·중복 방지·실패 자원 정리는 `Layer`의 `beginCreation()`, `checkCreation()`, `completeCreation()`, `failCreation()`으로 공유한다.
- Height·TMS·U3F 생성 API는 지도 등록까지 수행한다. 3D Tiles 예제는 생성한 레이어의 소유권을 보관한 뒤 `addLayer()`와 `layer.ready`를 처리한다. 예제의 `show()`는 다른 통합 레이어처럼 `super.showWhenReady()`와 유형별 이동 후처리를 연결한다. TMS XML 검증은 SDK의 정적 파서를 재사용한다.
- SDK 어댑터의 기존 생성·재정의 계약도 유지한다. Height·U3F는 `create(createLayer)`, TMS는 `create(options, createLayer)`, 3D Tiles는 `create(createLayer, prepareLayer)`에 콜백을 전달할 수 있다. 콜백을 생략하면 `createSdkLayer(options)`와 3D Tiles의 `prepareSdkLayer(layer)`를 사용한다.
- `createRuntime(BaseLayer, constructors)`는 파일 자원 등록, 생성, 마지막 표시 요청 및 해제를 소유하는 런타임 클래스를 반환한다.
- A3F는 기본 파일 가져오기에서 생성하지 않는다. 메타정보와 바이너리는 확장·전용 예제를 사용하라는 오류로 안내한다.
- A3F 폴더는 루트 메타정보에서 수집을 멈춰 지원하지 않는 형상·프레임을 미리 읽지 않는다. A3F 스키마와 높이 정책의 해석은 기존 확장에서 담당한다.

## 수명과 오류

생성 실패·취소 시 현재 회차의 레이어와 로컬 자원을 해제한다. 늦은 비동기 완료는 해제한 레이어를 다시 등록하지 않는다. UI의 선택 상태와 목록 등록은 호출 화면에서 관리한다.

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
