/**
 * GeOnDT가 자동 초기화를 시작할 때 읽는 공통 설정입니다.
 * 배포 시 GeOnDT.config.js로 제공되며, 일반 스크립트와 ES 모듈이 함께 사용합니다.
 * 고객 앱에서 재번들링하는 경우 설정을 수정한 뒤 앱을 다시 빌드하십시오.
 */
const config = {
    /**
     * worker·resource·wasm 폴더가 들어 있는 배포 디렉터리 URL입니다.
     * 빈 문자열이면 ES 모듈은 내장 자원 주소를, 일반 스크립트는 설치 경로를 사용합니다.
     * 예: '/service/geondt/' 또는 'https://example.com/geondt/'입니다.
     * 상대 경로는 서비스 문서의 기준 URL에서 해석하며, 끝의 슬래시는 자동 보완합니다.
     * 쿼리 문자열과 해시를 포함하지 않는 디렉터리 URL을 지정하십시오.
     *
     * @type {string}
     */
    baseUrl: '',

    /**
     * 라이선스 JSON 파일의 URL입니다. 비워 두면 localhost에서는 파일을 요청하지 않고 내장 개발용 라이선스를 사용합니다.
     * 그 밖의 호스트에서는 기본적으로 앱 서버의 /geondt.license.json을 읽습니다.
     * localhost에서 발급 파일을 시험하려면 '/geondt.license.json'처럼 경로를 명시하십시오.
     * 다른 위치에 배치할 때는 앱과 같은 출처의 경로를 지정하십시오.
     * '/viewer/licenses/geondt.license.json'은 앱 서버의 루트 기준이고,
     * './licenses/geondt.license.json'은 현재 HTML 문서의 기준 URL(document.baseURI)을 따릅니다.
     * SDK보다 먼저 기존 license.js를 로드한 경우에는 JSON을 조회하지 않습니다.
     *
     * @type {string}
     */
    licenseUrl: ''
};

export default config;
