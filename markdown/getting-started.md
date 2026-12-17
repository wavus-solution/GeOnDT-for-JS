# 내 PC에서 지도 띄우기

[GeOnDT 소개](../README.md)

이 예제에서는 항공사진 위를 이동하고 확대해 보면서 GeOnDT 지도를 다루는 방법을 익힙니다. 지도 생성과 해제 버튼을 눌러 보고, 처음 보이는 위치나 배경지도를 직접 바꿔 보세요.

이미 개발 중인 앱에 지도를 추가하려면 [내 프로젝트에 설치하기](../dist/README.md)를 참고하세요.

## 1. 예제를 선택하세요

| 하고 싶은 일 | 선택할 예제 |
|---|---|
| JavaScript로 간단하게 시작하기 | **[esm](../starters/esm/)** — 앱 빌드 없이 브라우저에서 실행 |
| TypeScript로 개발하기 | **[typescript-vite](../starters/typescript-vite/)** — 타입 검사와 앱 빌드 제공 |

두 예제에서 보이는 지도는 같습니다. 평소 사용하는 개발 환경에 맞춰 하나를 고르세요.

## 2. 선택한 예제를 실행하세요

**준비:** Node.js 22.12 이상과 npm을 설치하고, 아카이브 전체를 다운로드해 압축을 푸세요. `README.md`·`dist`·`starters`가 보이는 폴더에서 터미널을 엽니다.

아래에서 **선택한 예제의 명령만** 실행하세요.

**JavaScript를 선택했다면**

```sh
cd starters/esm
npm run setup
npm start
```

**TypeScript를 선택했다면**

```sh
cd starters/typescript-vite
npm run setup
npm ci
npm run dev
```

**브라우저에서 [http://localhost:5173/](http://localhost:5173/)을 여세요.** 두 예제 모두 `localhost`에서 별도 라이선스 파일 없이 실행됩니다. 배경지도가 표시되면 마우스로 이동·확대해 보세요. 화면의 **지도 해제 → 지도 생성** 버튼으로 다시 만들 수도 있습니다.

> 다음에 다시 실행할 때는 예제 폴더에서 **`npm start`**(JavaScript) 또는 **`npm run dev`**(TypeScript)만 실행하세요. 준비·설치는 처음 한 번이면 됩니다. 서버 종료는 터미널에서 `Ctrl+C`입니다.

## 3. 원하는 부분부터 바꿔 보세요

아래 경로는 선택한 예제 폴더를 기준으로 합니다. JavaScript는 `.js`, TypeScript는 `.ts` 파일을 수정하세요.

| 바꾸고 싶은 것 | 열어 볼 파일 | 수정할 부분 |
|---|---|---|
| 처음 보이는 위치·배경지도 | `src/settings.js` 또는 `src/settings.ts` | `home`: 초기 위치, `imageryUrl`: 배경지도 주소 |
| 지도에 연결할 기능·이벤트 | `src/main.js` 또는 `src/main.ts` | 지도 생성 이후의 기능 코드 |
| 버튼·화면 배치·지도 크기 | `index.html`, `style.css` | HTML과 스타일 |

기능을 추가할 때는 **[공식 예제](../doc/tutorial-official/index.html)**에서 사용 코드를 찾고, **[API 문서](../doc/api/index.html)**에서 옵션과 메서드를 확인하세요. 기존 서비스에 적용한다면 현재 프로젝트에 필요한 초기화·타입·리소스 연결 코드를 참고하면 됩니다.

## 필요할 때 펼쳐 보세요

<details>
<summary><strong>실행이 안 되거나 지도가 보이지 않아요</strong></summary>

| 보이는 상황 | 확인할 내용 |
|---|---|
| `node`·`npm` 명령을 찾지 못함 | Node.js 설치 후 터미널을 다시 열고 `node --version`으로 22.12 이상인지 확인하세요. |
| `static/geondt가 이미 있습니다` | 이미 준비된 예제입니다. 다시 준비할 필요가 없다면 `npm start` 또는 `npm run dev`로 실행하세요. 제품 교체나 복사 실패 복구는 아래 **제품 배포본 바꾸기**를 참고하세요. |
| 5173 포트를 사용할 수 없음 | 다른 예제나 개발 서버가 실행 중이면 먼저 종료하세요. |
| `localhost`에서 라이선스 JSON을 넣었는데 요청이 없음 | 기본값은 내장 개발용 라이선스입니다. 아래 **JSON 파일로 적용하기**에서 시험할 파일의 경로를 지정하는 방법을 확인하세요. |
| 라이선스 인증 실패 | `127.0.0.1`과 PC의 IP 주소에는 해당 주소용 라이선스가 필요합니다. `localhost`라면 직접 지정한 `licenseUrl`이나 배치한 파일을 확인하세요. [라이선스 문제 해결](license.md) |
| 제품 초기화 실패 | 화면·Console의 오류와 Network의 실패 요청을 확인하세요. `static/geondt`에 제품과 `GeOnDT.config.js`가 있는지 확인하세요. |
| 배경지도만 보이지 않음 | 기본 배경지도는 VWorld 영상지도입니다. 인터넷 연결과 Network의 타일 요청을 확인하세요. |

라이선스 인증과 지도 데이터 로드는 별도 단계입니다. 예제는 기본 오류를 화면과 Console에 표시합니다. 설정을 고쳤다면 페이지를 새로고침하세요. `index.html`을 더블클릭하지 말고 위의 개발 서버 주소로 접속하세요.

</details>

<details>
<summary><strong>새로 생긴 static·node_modules·build 폴더는 무엇인가요?</strong></summary>

**다운로드할 때는 없는 폴더입니다.** 다음 명령을 실행하면 선택한 예제 폴더 안에 만들어집니다.

| 폴더 | 만드는 명령 | 들어 있는 내용 |
|---|---|---|
| `static` | `npm run setup` | 실행에 사용할 SDK와 설정 파일(`static/geondt`) |
| `node_modules` | `npm ci` — TypeScript 예제 | TypeScript·Vite 등 개발 도구 |
| `build` | `npm run build` — TypeScript 예제 | 서버에 올릴 앱과 제품 파일 |

`setup`은 아카이브의 `dist`를 `static/geondt`에 복사합니다. 설정을 바꿀 때는 예제에 복사된 `GeOnDT.config.js`를 수정하세요.

예제의 `.gitignore`는 이 세 폴더를 Git 추적에서 제외합니다. 일반 JavaScript 예제는 의존성 설치와 앱 빌드 단계가 없어 `static`만 생성됩니다.

</details>

<details>
<summary><strong>타입을 검사하고 서비스에 배포하고 싶어요</strong></summary>

**TypeScript / Vite**

예제 폴더에서 실행하세요.

```sh
npm run build
npm run preview
```

`build`는 **타입 검사 후 앱을 빌드**합니다. [http://localhost:4173/](http://localhost:4173/)에서 빌드 결과를 확인하고, 서버에는 **`build` 폴더 안의 내용물 전체**를 올리세요. 타입만 검사하려면 `npm run typecheck`를 사용하세요. `npm run dev`는 타입 검사를 수행하지 않습니다.

Vite가 앱을 빌드하면서 `static`의 내용물을 `build`에 그대로 복사합니다. 제품 JS·타입·worker·리소스를 같은 배포본으로 유지하세요. TypeScript는 `static/geondt/GeOnDT.modules.d.ts`와 그 선언이 참조하는 `types`를 사용합니다.

**일반 JavaScript / ES 모듈**

앱 빌드 없이 아래 파일을 HTTP 서버의 서비스 폴더에 배치하세요. `static`은 **폴더 안의 내용물**을 옮깁니다.

```text
서비스 폴더/
├─ index.html
├─ style.css
├─ src/
└─ geondt/       ← static/geondt 전체
```

**두 예제 모두** 운영할 때는 아래 안내에 따라 서비스 도메인에 맞는 라이선스를 적용하세요. 하위 경로에 배치한다면 `/my-service/`처럼 끝에 `/`를 붙이거나 `/my-service/index.html`로 접속하세요. 서버는 JS·WASM 요청에 해당 파일과 올바른 Content-Type을 반환해야 합니다. 별도 SPA 라우팅은 예제에 포함되어 있지 않습니다.

</details>

<details>
<summary><strong>서비스 도메인이나 제품 경로를 바꾸고 싶어요</strong></summary>

**내 PC에서 실행할 때**

`http://localhost:5173/`처럼 호스트 이름이 `localhost`라면 포트와 관계없이 그대로 실행하세요. 다른 주소에서 서비스할 때는 해당 주소로 [라이선스를 발급](https://3d-wiki.geon.kr/?page_id=153)받아 다음 두 방식 중 하나를 선택하세요.

**JSON 파일로 적용하기**

1. [발급 파일 변환 안내](license.md)에 따라 `geondt.license.json`을 준비해 선택한 예제의 `static/geondt.license.json`에 넣으세요. 두 개발 서버에서 이 파일의 주소는 `/geondt.license.json`입니다.
2. 운영 서버에서는 사이트 루트에 파일을 배치하세요. TypeScript 예제는 다시 빌드하면 `build/geondt.license.json`이 생성됩니다. 앱을 `/my-service/`에 배포해도 기본 조회 주소는 사이트 루트의 `/geondt.license.json`입니다.

운영 서버에 기본 경로로 배치하면 HTML이나 앱 코드를 수정할 필요가 없습니다. 다른 경로에 두려면 `static/geondt/GeOnDT.config.js`에서 `licenseUrl`에 해당 경로를 지정하세요. 예를 들어 `static/geondt/geondt.license.json`에 두었다면 `licenseUrl: './geondt/geondt.license.json'`으로 설정합니다.

**로컬에서 발급 파일 시험하기**

`localhost`에서는 기본적으로 JSON을 요청하지 않습니다. `localhost`용 파일을 `static/geondt.license.json`에 넣고 `static/geondt/GeOnDT.config.js`에서 `licenseUrl`을 `'/geondt.license.json'`으로 지정하세요. 지정한 파일이 없거나 잘못되면 초기화에 실패합니다. 시험이 끝나면 값을 `''`로 되돌려 내장 라이선스를 사용할 수 있습니다.

**기존 스크립트로 적용하기**

발급된 파일을 `static/license.js`로 저장하고 `index.html`의 `<head>`에 다음 태그를 추가하세요. 앱 모듈이 SDK를 불러오기 전에 실행되어야 합니다.

```html
<script src="/license.js"></script>
```

JavaScript 예제를 하위 폴더에 배포하고 `license.js`를 `index.html` 옆에 두었다면 `src="./license.js"`를 사용하세요. TypeScript 예제는 위 태그를 그대로 사용하면 Vite가 빌드할 때 경로를 조정합니다.

스크립트로 등록한 라이선스가 JSON보다 우선합니다. JSON으로 전환할 때는 이 태그를 제거하세요. TypeScript 예제에서 파일이나 설정을 변경한 뒤에는 다시 빌드하세요. 고객별 발급 파일은 공개 저장소에 올리지 마세요.

**SDK 경로 변경하기**

| 변경하려는 경로 | 설정 위치 |
|---|---|
| 제품 모듈 URL | `src/settings.js` 또는 `src/settings.ts`의 `moduleUrl` |
| Worker·WASM 등 리소스 기준 URL | `static/geondt/GeOnDT.config.js`의 `baseUrl` |

기본 설정에서는 SDK가 리소스 경로를 자동으로 결정합니다. 리소스를 별도 서버에 두는 경우에만 `baseUrl`에 해당 폴더 주소를 지정하고 교차 출처 요청을 허용하세요.

</details>

<details>
<summary><strong>예제를 별도 프로젝트로 옮기거나 제품 배포본을 바꾸고 싶어요</strong></summary>

`setup`까지 마친 예제는 **생성된 `static`을 포함해** 폴더 전체를 원하는 작업 위치로 옮겨 사용할 수 있습니다. 아직 준비하지 않았거나 다른 배포본을 사용하려면 예제 폴더에서 경로를 지정하세요.

```sh
npm run setup -- --sdk "D:/delivery/dist"
```

**이미 `static/geondt`가 있다면:** 수정한 설정을 백업하고 **해당 예제의 `static/geondt`만** 삭제한 뒤 준비 명령을 다시 실행하세요. 복사 도중 실패해 폴더가 일부만 생성된 경우도 같습니다. 준비 후 필요한 설정을 다시 적용하세요.

기존 스크립트 방식으로 사용할 때만 준비 명령에 `--license "D:/delivery/license.js"`를 추가할 수 있습니다. 이 옵션은 `static/license.js`가 없을 때 파일만 복사합니다. 실행하려면 위 안내대로 `index.html`에 스크립트 태그를 추가하세요. TypeScript 예제는 제품 교체 후 타입 검사와 빌드로 호환성을 확인하세요.

</details>

AI에게 기능 구현을 맡긴다면 [AI 작업자를 위한 개발 지침](development-guide.md)을 함께 전달하세요.
