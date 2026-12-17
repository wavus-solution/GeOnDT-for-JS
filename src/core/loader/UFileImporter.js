/// <reference path="./UFileImporter.types.js" />
import {INTERNAL} from '@union3d/core/loader/UFileImporter.internal';

/**
 * 브라우저에서 선택한 파일 묶음을 분석하고 지도 레이어로 가져옵니다. <br>
 * 파일 선택 UI와 목록·팝업은 호출 화면이 소유합니다. 생성한 런타임의 dispose()는 진행 중인 요청과 로컬 파일 자원을 함께 해제합니다. <br>
 * SDK 기본 형식을 대상으로 하며 확장 형식은 해당 확장의 전용 로딩 기능을 사용합니다.
 *
 * @group Loader
 * @class UFileImporter
 */
class UFileImporter {
    /** @type {UFileImportAnalysis} */
    static Analysis = INTERNAL.Analysis;

    /** @type {UFileImportDefinition} */
    static Definition = INTERNAL.Definition;

    /** @type {UFileImportDirectory} */
    static Directory = INTERNAL.Directory;

    /** @type {UFileImportDisplay} */
    static Display = INTERNAL.Display;

    /** @type {UFileImportPlacement} */
    static Placement = INTERNAL.Placement;

    /** @type {Record<string,UFileImportSourceType>} */
    static sourceTypes = INTERNAL.sourceTypes;

    /**
     * 화면의 기본 레이어에 SDK의 형식별 생성 어댑터를 연결합니다. <br>
     * 기본 클래스는 union3D·app·name·info·options와 표시·해제 상태를 보관합니다. <br>
     * TMS 상세 조회에는 selectServer(), 서버 기반 3D Tiles에는 selectServer()와 정적 readServerData()가 필요합니다. <br>
     * 반환된 어댑터의 create()에 SDK 생성 콜백을 전달해 화면별 생성 방식을 연결할 수 있습니다. <br>
     * 기존 createSdkLayer(options)와 3D Tiles의 prepareSdkLayer(layer) 재정의도 지원합니다.
     * @param {Function} BaseLayer 예제 Layer와 같은 ready·show·showWhenReady·dispose 및 필요한 서버 조회 계약을 제공하는 기본 레이어
     * @param {{tmsUrl?:string,useProxy?:boolean}} [settings={}] TMS 서비스 주소와 프록시 기본값
     * @returns {UFileImportLayerAdapters} 같은 기본 레이어를 상속하는 생성 어댑터
     */
    static createLayerAdapters(BaseLayer, settings = {}) {
        return INTERNAL.createLayerAdapters(BaseLayer, settings);
    }

    /**
     * 파일 자원과 레이어의 생성·표시·해제를 소유하는 런타임 클래스를 만듭니다. <br>
     * 정의는 Definition.build()로 구성하고 생성한 런타임의 create() 완료 후 show()를 호출합니다.
     * @param {Function} BaseLayer ready·show·showWhenReady·dispose를 제공하는 기본 레이어
     * @param {UFileImportLayerAdapters} constructors createLayerAdapters()의 결과 또는 화면에서 확장한 생성 어댑터
     * @returns {UFileImportRuntimeConstructor} SDK·지도·이름·식별자·생성 정의를 받는 런타임 생성자
     */
    static createRuntime(BaseLayer, constructors) {
        return INTERNAL.createRuntime(BaseLayer, constructors);
    }
}

export {UFileImporter};
