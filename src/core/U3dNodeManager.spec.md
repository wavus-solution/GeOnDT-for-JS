# U3dNodeManager 명세

> 상태: 구현 관찰 초안

## 1. 개요

어댑터 등 외부 객체를 기준으로 노드를 등록하고 방향 연결을 관리한다. 노드는 입력·출력 연결의 식별 참조를 보관하며, 관리자는 연결의 양 끝 노드 식별자와 사용자 자료를 보관한다. `GeOnDT.node`와 `tutorial-official/flowObject.html`에서 사용한다. 관리자는 싱글턴이며 외부 객체의 렌더 자원을 소유하지 않는다.

## 3. 정규 자연어 수도코드

```spec
U3dNodeManager extends UEventDispatcher 클래스 정의
    의존: UEventDispatcher — 이벤트 기반; 상속: {UEventDispatcher}
    static Event: object = {LINK_REGISTERED: 'linkRegistered', BRANCH: 'branch'}
    static #instance: U3dNodeManager | null = null
    #nodes: Map<string, U3dNode> = 빈 Map
    #links: Map<string, object> = 빈 Map
        연결 값은 id, from, to와 userData를 보관한다.
    #byAnchor: Map<string, string> = 빈 Map
        외부 객체 키에 대응하는 노드 식별자다.

    constructor()
        의존: UEventDispatcher — 이벤트 초기화; 생성자: {super()}
        동작: 부모를 초기화한 뒤 기존 싱글턴이 있으면 반환하고, 없으면 현재 객체를 싱글턴으로 저장한다.
    static get Instance() -> U3dNodeManager
        동작: 싱글턴이 없으면 생성하고 현재 싱글턴을 반환한다.
    get nodes() -> Map<string, U3dNode>
        동작: 내부 노드 Map 자체를 반환하며 외부 쓰기를 차단하지 않는다.
    #getAnchorKey(anchor: object) -> string | undefined
        동작: getName이 truthy이면 그 호출 결과를 반환하고, 아니면 name을 우선하여 uuid로 보완한다.
    addNode(anchor: object, key?: string) -> U3dNode
        의존: U3dNode — 노드 생성; 생성자: {new U3dNode()}
        동작:
            key가 null 또는 undefined이면 외부 객체 키를 구한다.
            truthy 키가 기존 노드에 연결되어 있으면 그 노드를 반환한다. 인덱스만 남아 있으면 해당 인덱스를 제거한다.
            anchor와 원래 key로 노드를 만들고 id로 등록한다. truthy 외부 객체 키가 있으면 노드 id를 연결하여 저장하고 새 노드를 반환한다.
    registerNode(node: U3dNode) -> void
        동작: id가 falsy이면 식별자를 생성하고 노드 Map에 저장한다. 외부 객체 키 인덱스는 만들지 않는다.
    getNodes() -> Array<U3dNode>
        동작: 현재 노드 참조의 새 배열을 반환한다.
    getNode(nodeId: string) -> U3dNode | undefined
        동작: 식별자에 대응하는 노드를 반환하며 없으면 undefined다.
    getLinks() -> Array<object>
        동작: 현재 연결 레코드 참조의 새 배열을 반환한다.
    removeNode(nodeOrId: string | U3dNode) -> boolean
        의존:
            U3dNode — 종류 판정과 노드 참조 정리; 상수: {U3dNode}; 함수: {dispose()}
            UEventDispatcher — 제거 이벤트; 함수: {dispatchEvent()}
        동작:
            문자열이나 U3dNode가 아니면 TypeError를 전달한다. 현재 관리 노드가 없거나 같은 id의 다른 객체이면 false를 반환한다.
            노드 Map과 해당 id의 외부 객체 키 인덱스를 먼저 제거하여 같은 노드의 해제 재진입을 차단한다.
            연결 레코드의 양 끝 id를 검사하여 이 노드와 연결된 링크를 해제한다.
            노드의 anchor와 입력·출력 참조를 정리하고 nodeRemoved로 nodeId와 노드를 전달한 뒤 true를 반환한다. 외부 객체의 렌더 자원은 해제하지 않는다.
    clear() -> void
        동작:
            연결 id 스냅샷을 순회하여 해제한 뒤 노드 스냅샷을 순회하여 제거하고 외부 객체 키 인덱스를 비운다.
            관리자의 이벤트 구독과 외부 객체의 렌더 자원은 유지한다.
    registerLink(from: U3dNode, to: U3dNode, key?: string, userData?: Record<string, unknown>) -> string
        의존:
            U3dNode — 양 끝 연결 참조; 함수: {addOutput(), addInput()}; 속성 읽기: {id, inputs, outputs}; 속성 쓰기: {id}
            UEventDispatcher — 등록·차수 이벤트; 함수: {dispatchEvent()}
        동작:
            from과 to가 U3dNode가 아니면 TypeError를 전달한다. 같은 객체 또는 같은 truthy id의 자기 연결은 RangeError를 전달한다.
            null 또는 undefined가 아닌 key가 문자열이 아니면 TypeError를, 빈 문자열이면 RangeError를 전달한다. 같은 id의 다른 관리 노드가 있으면 RangeError를 전달한다.
            userData.object가 객체이고 isFlowPipe가 truthy이며 uuid가 문자열이면 파이프 식별자로 선택한다.
            key가 null 또는 undefined이면 선택한 파이프 식별자를 사용하고, 파이프 식별자가 null이면 연결 식별자를 생성한다.
            흐름 파이프의 truthy uuid가 있고 같은 파이프 객체가 다른 연결 id로 등록되어 있으면 변경 전에 RangeError를 전달한다. 서로 다른 파이프의 병렬 연결은 허용한다.
            같은 연결 식별자가 있으면 기존 연결을 해제한다.
            from과 to의 id가 falsy이면 생성하며 관리자에 없으면 등록한다.
            from의 출력과 to의 입력에 같은 id 참조를 추가하고, id·양 끝 id·userData로 연결 레코드를 저장한다.
            linkRegistered를 전달한다. from에 입력이 하나 이상 있었으면 chained를 전달한다.
            from의 출력이 증가하여 둘 이상이면 branch를, to의 입력이 증가하여 둘 이상이면 merge를 전달한다.
            to의 입력 차수가 바뀌었으면 nodeDegreeChanged를 전달하고 연결 id를 반환한다.
    unregisterLink(linkId: string) -> void
        의존:
            U3dNode — 연결 집합 조회; 속성 읽기: {inputs, outputs}
            UEventDispatcher — 차수·해제 이벤트; 함수: {dispatchEvent()}
        동작:
            연결이 없으면 종료한다. from의 출력과 to의 입력에서 id가 일치하는 참조를 제거한다.
            각 차수가 바뀌면 nodeDegreeChanged를 전달한다. 출력 또는 입력이 둘 이상에서 둘 미만으로 줄면 각각 branchResolved 또는 mergeResolved를 전달한다.
            연결 레코드를 제거하고 linkId와 기존 레코드로 edgeUnregistered를 전달한다.
    getLink(linkId: string) -> object | undefined
        동작: 연결 레코드를 반환하며 없으면 undefined다.
    getOutLinks(node: U3dNode) -> Array<object>
        의존: U3dNode — 출력 연결 참조; 속성 읽기: {outputs}
        동작: node.outputs에서 truthy id로 등록 연결을 조회하여 존재하는 레코드만 새 배열로 반환한다.
    getInputLinks(node: U3dNode) -> Array<object>
        의존: U3dNode — 입력 연결 참조; 속성 읽기: {inputs}
        동작: node.inputs에서 truthy id로 등록 연결을 조회하여 존재하는 레코드만 새 배열로 반환한다.
    #makeId(prefix: string) -> string
        의존: Web API — 식별자 생성; 함수: {crypto.randomUUID()}
        동작: crypto.randomUUID를 사용할 수 있으면 prefix와 결합하고, 없으면 현재 시각과 난수로 식별자를 만들어 반환한다.
    #deleteLinkFromSet(set: Set<object>, edgeId: string) -> void
        동작: 집합에서 id가 일치하는 첫 참조만 제거하고 종료하며 없으면 변경하지 않는다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
