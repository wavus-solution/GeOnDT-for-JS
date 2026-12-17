# GeOnDT for JS

GeOnDT for JS is a JavaScript SDK for building interactive 3D maps in the browser. Place buildings and infrastructure on terrain, overlay aerial imagery, and give people tools to explore and measure the places they see. TypeScript declarations are included.

[Explore the examples](https://3d.geon.kr/doc/tutorial-official/edition/index.html) · [Getting started](https://3d.geon.kr/doc/home/index.html?doc=geonDtStart.html) · [API reference](https://3d.geon.kr/doc/api/index.html)

## What you can build

- **City and infrastructure viewers.** Bring 3D Tiles and BIM models into their geographic context. Let users select a building or component and display its attributes in your application.
- **Terrain and imagery maps.** Drape aerial photos over elevation data, add XYZ or WMS imagery, and adjust layer visibility and opacity to compare what is on the ground.
- **Field and asset maps.** Mark an inspection point, draw an access route, or outline a work zone with points, lines, and polygons placed at geographic coordinates.
- **Spatial analysis tools.** Measure distances and areas, draw a terrain profile along a line, or examine how sunlight exposure varies across a building.

## Try a starter project

Explore a map with aerial imagery before connecting your own data. Both starters let you pan and zoom, change the starting view, and create or dispose of the map.

| Project | What you can try |
| --- | --- |
| [JavaScript · ES modules](starters/esm/) | Run the map in a browser without a build step. |
| [TypeScript · Vite](starters/typescript-vite/) | Check types and build the app for deployment. |

Download the repository and follow the [starter setup instructions](markdown/getting-started.md).

## Map buildings over aerial imagery

In your own app, use an XYZ layer for aerial imagery and a 3D Tiles layer for buildings. The camera moves to the extent of the building dataset.

Install the [npm package](https://www.npmjs.com/package/@geondt/geondt-for-js) in your browser project.

```sh
npm install @geondt/geondt-for-js
```

Add a map container and load `main.js` in `index.html`.

```html
<div id="map" style="height: 80vh"></div>
<script type="module" src="./main.js"></script>
```

Create `main.js` in the same folder. **Replace both `example.com` URLs** with the addresses of your imagery service and a georeferenced tileset covering the same area. If the data comes from another origin, its server must allow requests from your app.

```js
import { GeOnDT } from '@geondt/geondt-for-js';

async function start() {
    await GeOnDT;
    const app = new GeOnDT.U3dAPP({ containername: 'map' });

    const aerial = new GeOnDT.image.U3dImageXYZLayer({
        name: 'aerial',
        baseUrl: 'https://imagery.example.com/aerial/{z}/{x}/{-y}.png'
    });
    app.addLayer(aerial);
    app.setNameBaseLayer('aerial');
    app.showLayer('aerial', true);

    const buildings = new GeOnDT.model.U3dModelTilesLayer({
        name: 'buildings',
        baseUrl: 'https://models.example.com/city/tileset.json'
    });
    app.addLayer(buildings);
    await buildings.ready;
    app.showLayer('buildings', true);
    await app.fitLayerExtent('buildings');
}

start().catch(console.error);
```

Open the page through your project's development server. You should see the buildings over the aerial imagery. To adapt the example to your data, check these two settings.

- **XYZ imagery.** Match the URL template and file extension to your service. `{z}` is the zoom level and `{x}` is the column. Use `{-y}` to reverse the SDK's row index or `{y}` to keep its order.
- **3D Tiles.** Point `baseUrl` to the root `tileset.json`. After `buildings.ready` resolves, `fitLayerExtent` can use the dataset's bounds to position the camera. Individual tiles load as you explore.

To serve the SDK yourself, copy the complete [dist folder](dist/) alongside `index.html` and change the import path to `./dist/GeOnDT.modules.js`. The [SDK guide](dist/README.md) also covers classic script tags and bundling.

## Licensing and deployment

The same rules apply to npm and self-hosted installations over HTTP and HTTPS. Use the address people visit to open the app when you [request or renew a license](https://3d-wiki.geon.kr/?page_id=153).

| App address | License |
| --- | --- |
| `localhost` on any port | The SDK uses its built-in development license without requesting a file. To test a JSON license issued for `localhost`, set `licenseUrl` to the file path, for example `/geondt.license.json`. |
| `127.0.0.1`, a LAN IP, a machine name, or a staging or production domain | Use a license issued for that address. |

**JSON file.** On hosts other than `localhost`, serve `/geondt.license.json` at the site root. For `https://maps.example.com/viewer/`, the SDK reads `https://maps.example.com/geondt.license.json` automatically. For a different location, set `licenseUrl` in `GeOnDT.config.js` to a path on the same origin.

**Existing script.** If you already have a `license.js` file, load it before the SDK or the module that imports it. The script takes precedence over JSON. See the [starter instructions](markdown/getting-started.md) for file locations and the script tag.

Imagery and tile services may require their own API keys. For offline license conversion, custom paths, and troubleshooting, see the [licensing guide](markdown/license.md).

## Explore this repository

Serve the repository root with a local web server to browse the bundled HTML guides and examples.

| Resource | What you will find |
| --- | --- |
| [Getting started](doc/home/index.html?doc=geonDtStart.html) · [Examples](doc/tutorial-official/index.html) | Map setup, camera controls, layers, and working examples |
| [API reference](doc/api/index.html) · [Type declarations](dist/GeOnDT.modules.d.ts) | Classes, options, method signatures, and return types |
| [API index](api-index.json) · [Reference source](src/) | Public implementations, declarations, and specifications by API |
| [Package manifest](package-manifest.json) | Build date, file sizes, and checksums |

Use the npm package or `dist` to run your app. For AI-assisted development, share the [development guide](markdown/development-guide.md) and [reference guide](markdown/reference-guide.md) with your coding assistant. [Product support](https://3d-wiki.geon.kr/)

---

<details>
<summary>한국어 사용 안내 열기</summary>

## GeOnDT for JS

GeOnDT for JS는 브라우저에서 대화형 3차원 지도를 만드는 JavaScript SDK입니다. 지형 위에 건물과 기반 시설을 배치하고 항공사진을 겹쳐 표시할 수 있습니다. 사용자는 화면에 보이는 장소를 직접 탐색하고 측정할 수 있습니다. TypeScript 타입 선언도 함께 제공합니다.

[공식 예제 둘러보기](https://3d.geon.kr/doc/tutorial-official/edition/index.html) · [시작하기](https://3d.geon.kr/doc/home/index.html?doc=geonDtStart.html) · [API 레퍼런스](https://3d.geon.kr/doc/api/index.html)

### 어떤 지도를 만들 수 있나요?

- **도시·시설물 뷰어.** 3D Tiles와 BIM 모델을 실제 지리적 위치에 배치합니다. 사용자가 건물이나 부재를 선택하면 앱에서 해당 객체의 속성을 보여 줄 수 있습니다.
- **지형·영상 지도.** 고도 데이터 위에 항공사진을 입히고 XYZ 또는 WMS 영상을 추가합니다. 레이어를 켜거나 끄고 불투명도를 조절하며 같은 지역을 비교할 수 있습니다.
- **현장·자산 관리 지도.** 점으로 점검 위치를 표시하고, 선으로 진입 경로를 그리고, 다각형으로 작업 구역을 표시합니다. 각 도형은 지정한 지리 좌표에 놓입니다.
- **공간 분석 도구.** 거리와 면적을 측정하고, 선을 따라 지형 단면을 그리거나, 건물의 위치별 일조량 차이를 살펴볼 수 있습니다.

### 시작 예제 실행하기

데이터를 직접 연결하기 전에 항공사진이 표시되는 지도를 먼저 실행해 보세요. 두 예제에서 지도를 이동하고 확대해 보거나 처음 보이는 위치를 바꿀 수 있습니다. 버튼으로 지도를 생성하고 해제하는 방법도 확인할 수 있습니다.

| 프로젝트 | 해 볼 수 있는 작업 |
| --- | --- |
| [JavaScript · ES 모듈](starters/esm/) | 앱 빌드 없이 브라우저에서 지도를 실행합니다. |
| [TypeScript · Vite](starters/typescript-vite/) | 타입을 검사하고 배포용 앱을 빌드합니다. |

저장소를 내려받은 뒤 [시작 예제 실행 안내](markdown/getting-started.md)에 따라 원하는 예제를 실행하세요.

### 항공사진 위에 3D 건물 표시하기

내 앱에서는 XYZ 레이어로 항공사진을 깔고 3D Tiles 레이어로 건물을 표시할 수 있습니다. 카메라는 건물 데이터의 범위로 이동합니다.

브라우저 프로젝트에 [npm 패키지](https://www.npmjs.com/package/@geondt/geondt-for-js)를 설치합니다.

```sh
npm install @geondt/geondt-for-js
```

`index.html`에 지도를 표시할 영역을 만들고 `main.js`를 불러옵니다.

```html
<div id="map" style="height: 80vh"></div>
<script type="module" src="./main.js"></script>
```

같은 폴더에 `main.js`를 만듭니다. **`example.com`으로 표시한 두 주소를 교체하세요.** 항공사진과 3D Tiles는 같은 지역을 포함해야 하며, 3D Tiles에는 위치 정보가 있어야 합니다. 데이터 서버의 출처가 앱과 다르다면 서버에서 앱의 요청을 허용해야 합니다.

```js
import { GeOnDT } from '@geondt/geondt-for-js';

async function start() {
    await GeOnDT;
    const app = new GeOnDT.U3dAPP({ containername: 'map' });

    const aerial = new GeOnDT.image.U3dImageXYZLayer({
        name: 'aerial',
        baseUrl: 'https://imagery.example.com/aerial/{z}/{x}/{-y}.png'
    });
    app.addLayer(aerial);
    app.setNameBaseLayer('aerial');
    app.showLayer('aerial', true);

    const buildings = new GeOnDT.model.U3dModelTilesLayer({
        name: 'buildings',
        baseUrl: 'https://models.example.com/city/tileset.json'
    });
    app.addLayer(buildings);
    await buildings.ready;
    app.showLayer('buildings', true);
    await app.fitLayerExtent('buildings');
}

start().catch(console.error);
```

프로젝트의 개발 서버에서 페이지를 열면 항공사진 위에 건물이 보입니다. 데이터를 연결할 때는 다음 두 가지를 확인하세요.

- **XYZ 영상.** URL 형식과 파일 확장자를 영상 서비스에 맞춥니다. `{z}`는 확대 단계, `{x}`는 열 번호입니다. SDK의 행 번호를 뒤집을 때는 `{-y}`를, 그대로 사용할 때는 `{y}`를 씁니다.
- **3D Tiles.** `baseUrl`에 최상위 `tileset.json` 주소를 넣습니다. `buildings.ready`로 초기화를 기다리면 `fitLayerExtent`가 데이터 범위를 기준으로 카메라를 이동할 수 있습니다. 지도를 탐색하는 동안 필요한 타일을 불러옵니다.

파일을 직접 설치하려면 `index.html` 옆에 [dist 폴더](dist/) 전체를 복사하고 import 경로를 `./dist/GeOnDT.modules.js`로 바꾸세요. [SDK 사용 안내](dist/README.md)에서 일반 스크립트로 연결하는 방법과 앱 빌드 시 참고 사항도 확인할 수 있습니다.

### 라이선스와 배포

npm 설치와 파일 직접 설치 모두 HTTP와 HTTPS에서 같은 기준이 적용됩니다. [라이선스 발급·갱신](https://3d-wiki.geon.kr/?page_id=153)을 요청할 때는 사용자가 브라우저에서 앱을 여는 주소를 알려 주세요.

| 앱 접속 주소 | 사용할 라이선스 |
| --- | --- |
| `localhost`의 모든 포트 | 파일 요청 없이 내장 개발용 라이선스를 사용합니다. `localhost`용 JSON을 시험하려면 `licenseUrl`에 `/geondt.license.json`처럼 파일 경로를 지정하세요. |
| `127.0.0.1`, 사내 IP, PC 이름, 개발·운영 도메인 | 해당 주소에 발급된 라이선스를 사용합니다. |

**JSON 파일로 배포하기.** `localhost` 이외의 호스트에서는 사이트 루트에 `/geondt.license.json`을 배치하세요. 앱 주소가 `https://maps.example.com/viewer/`이면 SDK가 `https://maps.example.com/geondt.license.json`을 자동으로 읽습니다. 다른 위치에 두려면 `GeOnDT.config.js`의 `licenseUrl`에 같은 출처의 경로를 지정하세요.

**기존 스크립트 사용하기.** 발급받은 `license.js`가 있다면 SDK 또는 SDK를 import하는 앱 모듈보다 먼저 실행하세요. 스크립트로 등록한 라이선스가 JSON보다 우선합니다. 파일 위치와 스크립트 태그는 [시작 예제 설정 안내](markdown/getting-started.md)에서 확인하세요.

영상과 타일 서비스에는 별도의 API 키가 필요할 수 있습니다. 오프라인 라이선스 변환, 경로 설정, 인증 오류 해결 방법은 [라이선스 안내](markdown/license.md)에서 확인하세요.

### 저장소에서 자료 찾기

저장소 루트를 로컬 웹 서버로 열면 배포본에 포함된 HTML 문서와 예제를 볼 수 있습니다.

| 자료 | 확인할 내용 |
| --- | --- |
| [시작하기](doc/home/index.html?doc=geonDtStart.html) · [공식 예제](doc/tutorial-official/index.html) | 지도 생성, 카메라 조작, 레이어 사용법과 실행 예제 |
| [API 문서](doc/api/index.html) · [타입 선언](dist/GeOnDT.modules.d.ts) | 클래스, 옵션, 메서드의 매개변수와 반환값 |
| [API 색인](api-index.json) · [참조 소스](src/) | API별 공개 구현, 타입 선언과 동작 명세 |
| [배포 파일 정보](package-manifest.json) | 빌드 시각, 파일 크기와 해시 |

앱 실행에는 npm 패키지 또는 `dist`를 사용하세요. AI 개발 도구를 사용한다면 [개발 지침](markdown/development-guide.md)과 [공식 자료 탐색 방법](markdown/reference-guide.md)을 함께 전달하세요. [제품 지원 및 문의](https://3d-wiki.geon.kr/)

</details>
