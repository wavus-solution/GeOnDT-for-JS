# GeOnDT for JS

GeOnDT for JS is a JavaScript SDK for building interactive 3D maps in the browser. Place buildings and infrastructure on terrain, overlay aerial imagery, and give people tools to explore and measure the places they see. TypeScript declarations are included.

[Explore the examples](https://3d.geon.kr/doc/tutorial-official/edition/index.html) · [Getting started](https://3d.geon.kr/doc/home/index.html?doc=geonDtStart.html) · [API reference](https://3d.geon.kr/doc/api/index.html)

## What you can build

- **City and infrastructure viewers.** Bring 3D Tiles and BIM models into their geographic context. Let users select a building or component and display its attributes in your application.
- **Terrain and imagery maps.** Drape aerial photos over elevation data, add XYZ or WMS imagery, and adjust layer visibility and opacity to compare what is on the ground.
- **Field and asset maps.** Mark an inspection point, draw an access route, or outline a work zone with points, lines, and polygons placed at geographic coordinates.
- **Spatial analysis tools.** Measure distances and areas, draw a terrain profile along a line, or examine how sunlight exposure varies across a building.

## Map buildings over aerial imagery

Use an XYZ imagery service as the basemap and a 3D Tiles dataset to show buildings in the same area. The camera moves to the buildings, so you can start with your own data without looking up a camera position.

Install the SDK in your browser project.

```sh
npm install @geondt/geondt-for-js
```

Add a map container and load `main.js` in `index.html`.

```html
<div id="map" style="height: 80vh"></div>
<script type="module" src="./main.js"></script>
```

Create `main.js` alongside the HTML file. Replace both `example.com` URLs with your own endpoints. If they are on another origin, the data server must allow requests from your app.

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

- **XYZ imagery.** `U3dImageXYZLayer` requests images by zoom level and tile coordinates. In the URL template, `{z}` is the zoom level, `{x}` is the column, and `{-y}` reverses the SDK's row index. Use `{y}` if your service follows the SDK's row order. Match the file extension to the images your service returns.
- **3D Tiles.** Give `U3dModelTilesLayer` the URL of the root `tileset.json`. The SDK uses that file to locate individual tiles. Once the layer metadata is ready, `fitLayerExtent` frames the dataset using its bounds. [3D Tiles guide](https://3d.geon.kr/doc/home/index.html?doc=modelTilesLayerStart.html)

## Licensing and deployment

The same licensing rules apply to npm and self-hosted installations over HTTP or HTTPS. The license is issued for the address people use to open your app. Imagery and tile providers manage access to their own data separately.

| Where you open the map | What to prepare |
| --- | --- |
| `localhost` on any port | The SDK uses its built-in development license without requesting a file. To test a JSON license issued for `localhost`, set `licenseUrl` to its path, for example `/geondt.license.json`. |
| `127.0.0.1`, a LAN IP, a machine name, or a staging or production domain | Obtain a license for that address. [Request or renew a license](https://3d-wiki.geon.kr/?page_id=153) |

**Deploy a JSON license.** On hosts other than `localhost`, serve the issued file at `/geondt.license.json`. For an app at `https://maps.example.com/viewer/`, the SDK automatically reads `https://maps.example.com/geondt.license.json`. No script tag or import is needed. To keep the file elsewhere, set `licenseUrl` in `GeOnDT.config.js` to a same-origin path such as `/viewer/licenses/geondt.license.json`.

**Use an existing license script.** Load `license.js` with a regular script tag before the SDK or the module that imports it. A registered script takes precedence over JSON. To switch an existing offline license to JSON, run the following command once, deploy the resulting file, and remove the old script tag. The domain and expiration date stay the same.

```sh
npx geondt-license ./license.js ./geondt.license.json
```

**If the map reports a license error**, open the browser's Network panel and check that the license URL serves the issued JSON file. A login page or an HTML fallback can also return HTTP 200. If the file loads, check the host and expiration information in the Console.

## Environment notes

**Self-hosted files.** Serve the supplied `dist` directory with its folder structure intact. For ES modules, use `./dist/GeOnDT.modules.js` as the import path in the example. For a classic script, load the files in the following order and use the global `GeOnDT` in `main.js`. The self-hosted license converter runs with `node ./dist/tools/convert-license.mjs ./license.js ./geondt.license.json`.

```html
<script id="GeOnDT" src="./dist/GeOnDT.min.js"></script>
<script src="./main.js"></script>
```

**Bundled applications.** With Vite or esbuild, import the package and use your normal browser build command. Deploy the complete output so workers, WebAssembly modules, and textures are available. To serve SDK assets from a directory you manage, set `baseUrl` in `GeOnDT.config.js`.

**Server-rendered applications.** Load the SDK in the browser. In Next.js, for example, run the following inside an async function called from a client component's `useEffect`. When using GeOnDT for React, render `GeOnDTProvider` after importing the SDK. Include Next.js static assets in the deployment.

```js
const { GeOnDT } = await import('@geondt/geondt-for-js');
await GeOnDT;
```

[Developer guide](https://3d.geon.kr/doc/home/index.html) · [Product support](https://3d-wiki.geon.kr/)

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

### 항공사진 위에 3D 건물 표시하기

XYZ 영상 서비스를 배경 지도로 쓰고, 같은 지역의 건물을 3D Tiles로 겹쳐 봅니다. 카메라는 건물 데이터의 범위로 이동하므로 별도로 시작 좌표를 찾을 필요가 없습니다.

브라우저 프로젝트에 SDK를 설치합니다.

```sh
npm install @geondt/geondt-for-js
```

`index.html`에 지도를 표시할 영역을 만들고 `main.js`를 불러옵니다.

```html
<div id="map" style="height: 80vh"></div>
<script type="module" src="./main.js"></script>
```

HTML 파일과 같은 폴더에 `main.js`를 만듭니다. 코드에 있는 두 `example.com` 주소를 사용할 데이터 주소로 바꾸세요. 데이터 서버의 출처가 앱과 다르다면 서버에서 앱의 요청을 허용해야 합니다.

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

- **XYZ 영상.** `U3dImageXYZLayer`는 확대 단계와 타일 좌표로 이미지를 요청합니다. URL의 `{z}`는 확대 단계, `{x}`는 열 번호, `{-y}`는 SDK의 행 번호를 뒤집은 값입니다. 영상 서비스의 행 번호가 SDK와 같은 방향이면 `{y}`를 사용하세요. 확장자도 서비스에서 제공하는 이미지 형식에 맞춥니다.
- **3D Tiles.** `U3dModelTilesLayer`에는 최상위 `tileset.json`의 주소를 지정합니다. SDK는 이 파일을 기준으로 개별 타일의 경로를 찾습니다. 레이어의 메타데이터가 준비되면 `fitLayerExtent`가 데이터 범위에 맞춰 카메라를 이동합니다. [3D Tiles 가이드](https://3d.geon.kr/doc/home/index.html?doc=modelTilesLayerStart.html)

### 라이선스와 배포

npm으로 설치하거나 파일을 직접 배치할 때 모두 같은 라이선스 기준이 적용되며, HTTP와 HTTPS를 지원합니다. 라이선스는 사용자가 브라우저에서 앱을 여는 주소를 기준으로 발급합니다. 항공사진이나 타일 데이터의 이용 권한은 해당 데이터 제공처에서 별도로 관리합니다.

| 지도를 여는 주소 | 준비할 내용 |
| --- | --- |
| `localhost`의 모든 포트 | 파일을 요청하지 않고 내장 개발용 라이선스를 사용합니다. `localhost`용 JSON을 시험하려면 `licenseUrl`에 `/geondt.license.json`처럼 파일 경로를 지정하세요. |
| `127.0.0.1`, 사내 IP, PC 이름, 개발·운영 도메인 | 해당 주소에서 유효한 라이선스를 준비합니다. [라이선스 발급·갱신 문의](https://3d-wiki.geon.kr/?page_id=153) |

**JSON 파일로 배포하기.** `localhost` 이외의 호스트에서는 발급받은 파일을 사이트 루트의 `/geondt.license.json`에 배치하세요. 예를 들어 앱 주소가 `https://maps.example.com/viewer/`이면 SDK는 `https://maps.example.com/geondt.license.json`을 자동으로 읽습니다. 별도 스크립트 태그나 import는 필요 없습니다. 다른 폴더에 두려면 `GeOnDT.config.js`의 `licenseUrl`에 `/viewer/licenses/geondt.license.json`처럼 같은 출처의 경로를 지정하세요.

**기존 라이선스 스크립트 사용하기.** 일반 스크립트 태그로 `license.js`를 SDK 또는 SDK를 import하는 앱 모듈보다 먼저 불러오세요. 스크립트로 등록한 라이선스가 JSON보다 우선합니다. 기존 오프라인 라이선스를 JSON으로 전환하려면 아래 명령을 한 번 실행한 뒤, 생성한 파일을 배치하고 기존 스크립트 태그를 제거하세요. 발급 도메인과 유효기간은 그대로 유지됩니다.

```sh
npx geondt-license ./license.js ./geondt.license.json
```

**라이선스 오류가 표시되면** 브라우저 개발자 도구의 Network에서 라이선스 주소가 실제 발급받은 JSON을 반환하는지 확인하세요. 로그인 화면이나 앱의 기본 HTML이 HTTP 200으로 반환될 수도 있습니다. 파일이 정상이라면 Console에서 접속 호스트와 유효기간 안내를 확인하세요.

### 환경별 참고 사항

**파일을 직접 배치하는 경우.** 배포받은 `dist` 폴더의 구조를 유지한 채 서비스합니다. ES 모듈을 사용한다면 예제의 import 경로를 `./dist/GeOnDT.modules.js`로 바꿉니다. 일반 스크립트 방식에서는 다음 순서로 파일을 로드하고 `main.js`에서 전역 `GeOnDT`를 사용합니다. 함께 제공된 라이선스 변환 도구는 `node ./dist/tools/convert-license.mjs ./license.js ./geondt.license.json`으로 실행합니다.

```html
<script id="GeOnDT" src="./dist/GeOnDT.min.js"></script>
<script src="./main.js"></script>
```

**앱을 번들링하는 경우.** Vite와 esbuild에서는 패키지를 import하고 기존 브라우저 빌드 명령을 사용합니다. Worker·WebAssembly 모듈·텍스처를 불러올 수 있도록 빌드 결과물 전체를 배포합니다. 직접 관리하는 SDK 자원 폴더를 사용하려면 `GeOnDT.config.js`의 `baseUrl`을 지정합니다.

**서버 렌더링을 사용하는 경우.** SDK는 브라우저에서 불러옵니다. 예를 들어 Next.js에서는 클라이언트 컴포넌트의 `useEffect`에서 비동기 함수를 호출하고 그 안에서 다음 코드를 실행합니다. GeOnDT for React를 함께 사용한다면 SDK를 import한 뒤 `GeOnDTProvider`를 렌더링합니다. 운영 서버에는 Next.js가 생성한 정적 파일도 함께 배포합니다.

```js
const { GeOnDT } = await import('@geondt/geondt-for-js');
await GeOnDT;
```

[개발 가이드](https://3d.geon.kr/doc/home/index.html) · [제품 지원 및 문의](https://3d-wiki.geon.kr/)

</details>
