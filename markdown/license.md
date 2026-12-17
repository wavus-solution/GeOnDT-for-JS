# GeOnDT 라이선스 적용 안내

[제품 소개](../README.md) · [시작 예제 실행](getting-started.md)

웹 서비스를 배포할 때는 사용자가 어떤 주소로 접속하는지 먼저 확인하세요. 예를 들어 개발자가 `localhost`에서 만든 지도를 `maps.example.com`에 공개한다면 `maps.example.com`에서 사용할 라이선스를 준비합니다.

## 개발 및 운영 라이선스

npm 설치와 파일 직접 설치에 같은 기준이 적용됩니다. HTTP와 HTTPS를 모두 지원합니다.

| 접속 환경 | 준비할 내용 |
| --- | --- |
| `localhost` (포트 무관) | 기본 설정에서는 파일 요청 없이 내장 개발용 라이선스를 사용합니다. 발급 파일을 시험하려면 JSON의 경로를 지정하거나 기존 스크립트를 먼저 실행하세요. |
| `127.0.0.1`, 사내 IP, PC 이름, 개발·운영 도메인 | 해당 주소에서 유효한 라이선스를 준비합니다. |

[라이선스 발급·갱신 요청](https://3d-wiki.geon.kr/?page_id=153) 시 실제 접속할 개발·운영 도메인을 알려 주세요. 지도·영상 등 외부 데이터 서비스의 이용 권한과 API 키는 별도로 확인합니다.

### 방법 A. JSON 파일 배치

발급받은 `geondt.license.json`이 있으면 그대로 사용합니다. 기존 오프라인 `license.js`만 있다면 설치 방식에 맞는 명령 **하나**를 실행합니다.

```sh
# npm으로 설치한 프로젝트
npx geondt-license ./license.js ./geondt.license.json

# dist 폴더를 직접 설치한 프로젝트
node ./dist/tools/convert-license.mjs ./license.js ./geondt.license.json
```

변환은 한 번만 수행하면 됩니다. 파일 이름만 바꾸면 동작하지 않습니다. 변환해도 발급 도메인과 유효기간은 유지됩니다. 출력 파일이 이미 있으면 다른 이름으로 생성한 뒤 배포 파일을 교체하세요. 온라인 인증용 스크립트는 기존 방식으로 로드하거나 오프라인 발급을 문의하세요.

운영 서버에서는 **브라우저에서 `/geondt.license.json`으로 열리는 위치**에 파일을 둡니다. 앱이 `https://maps.example.com/viewer/`에 있어도 기본 요청 주소는 `https://maps.example.com/geondt.license.json`입니다. HTML에 태그를 추가하거나 직접 fetch할 필요가 없습니다.

- 이 저장소의 JavaScript·TypeScript 시작 예제에서는 `static/geondt.license.json`에 넣습니다. 두 개발 서버 모두 이 파일을 사이트 루트에서 제공합니다. TypeScript 예제에서는 빌드할 때 `build/geondt.license.json`으로 복사됩니다.
- 별도로 만든 Vite 기본 프로젝트에서는 `public/geondt.license.json`에 넣고 빌드합니다. 운영 서버에서도 사이트 루트에 파일이 제공되는지 확인하세요.
- 일반 웹 서버에서는 사이트 루트에 배치합니다. 같은 경로의 파일만 갱신하면 SDK를 다시 빌드할 필요가 없습니다.
- 기존 `license.js` 로드 코드가 있다면 제거하세요. 브라우저에 먼저 등록된 스크립트 방식이 JSON보다 우선합니다.

#### localhost에서 발급 파일을 시험하거나 JSON 경로를 변경하는 경우

`localhost`에서는 사이트 루트에 파일을 두어도 자동으로 읽지 않습니다. 두 시작 예제에서 시험하려면 `static/geondt.license.json`에 `localhost`용 파일을 넣고, `static/geondt/GeOnDT.config.js`의 `licenseUrl`을 아래와 같이 지정하세요. 앱 페이지와 같은 출처(프로토콜·호스트·포트)에서 파일을 제공해야 합니다.

```js
export default {
    baseUrl: '',
    licenseUrl: '/geondt.license.json'
};
```

| 설정값 | 찾는 위치 |
| --- | --- |
| `''` 또는 생략 | `localhost`에서는 내장 개발용 라이선스 사용, 그 밖의 호스트에서는 사이트 루트의 `/geondt.license.json` 조회 |
| `'/geondt.license.json'` | `localhost`를 포함한 모든 호스트에서 사이트 루트의 JSON 조회 |
| `'/viewer/licenses/geondt.license.json'` | 사이트 루트부터 지정한 경로 |
| `'./licenses/geondt.license.json'` | 현재 HTML의 기준 URL(`document.baseURI`)에서 해석한 경로 |

`baseUrl`은 Worker·WASM 등 SDK 자원의 위치입니다. 라이선스 주소에는 영향을 주지 않습니다. 직접 설치했다면 배포 폴더의 설정을 수정합니다. npm 앱이 SDK 설정을 번들에 포함한다면 설정 변경을 빌드에 반영해야 합니다. 운영 환경에서는 기본 URL에서 JSON을 제공하면 `node_modules`의 설정 파일을 수정할 필요가 없습니다.

### 방법 B. 기존 license.js 유지

파일을 원하는 위치에 두고 **SDK 또는 SDK를 import하는 앱보다 먼저** 실행합니다. 순서가 바뀔 수 있는 `async`는 붙이지 마세요.

```html
<script src="/licenses/license.js"></script>
<script type="module" src="./main.js"></script>
```

일반 스크립트 방식이라면 두 번째 태그 자리에 `GeOnDT.min.js` 로드 태그를 둡니다. 스크립트 방식이 설정되면 SDK는 JSON을 요청하지 않습니다.

이 저장소의 시작 예제에서는 `static/license.js`를 배치한 뒤 `index.html`의 `<head>`에 `<script src="/license.js"></script>`를 추가합니다. JSON으로 전환할 때는 이 태그를 제거하세요. [시작 예제 설정 방법](getting-started.md)

### 초기화가 되지 않을 때

| 증상 | 확인할 내용 |
| --- | --- |
| `localhost`에서 파일을 두었는데 JSON 요청이 없음 | `licenseUrl`에 경로를 지정하고 기존 `license.js`가 먼저 실행되는지 확인하세요. |
| localhost에서도 인증 실패 | 직접 지정한 경로, 잘못된 JSON, 권한 오류, 만료된 스크립트가 있는지 확인하세요. 명시한 설정의 실패는 내장 값으로 대체되지 않습니다. |
| 운영에서 404·403 또는 JSON 형식 오류 | 개발자 도구의 Network에서 요청 URL과 응답 본문을 확인하세요. 로그인 페이지나 SPA의 HTML이 200으로 반환될 수도 있습니다. |
| JSON을 교체했는데 적용되지 않음 | 이전 스크립트 로드 코드를 제거하고 캐시와 실제 응답을 확인하세요. 변경 후 페이지를 새로고침하세요. |
| 도메인·기간 오류 | Console의 접속 호스트와 발급 조건을 대조하고 필요하면 재발급을 요청하세요. |

발급 파일은 브라우저에서 읽을 수 있어야 합니다. 고객별 발급 파일을 공개 저장소나 공용 npm 패키지에 포함하지 말고 각 서비스에 배치하세요.
