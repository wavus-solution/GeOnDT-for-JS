import { a as e, c as t, d as n, f as r, g as i, h as a, i as o, l as s, m as ee, n as c, o as te, p as ne, r as re, s as ie, t as ae, u as oe } from "./editor.api2-DZM9i8SW.js";
import { t as se } from "./example-source-token-CdCRXqED.js";
//#region node_modules/monaco-editor/esm/vs/language/typescript/lib/typescriptServicesMetadata.js
var ce = "5.9.3", le = /* @__PURE__ */ i({
	JsxEmit: () => de,
	ModuleKind: () => ue,
	ModuleResolutionKind: () => me,
	NewLineKind: () => fe,
	ScriptTarget: () => pe,
	getJavaScriptWorker: () => be,
	getTypeScriptWorker: () => ye,
	javascriptDefaults: () => ve,
	typescriptDefaults: () => l,
	typescriptVersion: () => ge
}), ue = /* @__PURE__ */ ((e) => (e[e.None = 0] = "None", e[e.CommonJS = 1] = "CommonJS", e[e.AMD = 2] = "AMD", e[e.UMD = 3] = "UMD", e[e.System = 4] = "System", e[e.ES2015 = 5] = "ES2015", e[e.ESNext = 99] = "ESNext", e))(ue || {}), de = /* @__PURE__ */ ((e) => (e[e.None = 0] = "None", e[e.Preserve = 1] = "Preserve", e[e.React = 2] = "React", e[e.ReactNative = 3] = "ReactNative", e[e.ReactJSX = 4] = "ReactJSX", e[e.ReactJSXDev = 5] = "ReactJSXDev", e))(de || {}), fe = /* @__PURE__ */ ((e) => (e[e.CarriageReturnLineFeed = 0] = "CarriageReturnLineFeed", e[e.LineFeed = 1] = "LineFeed", e))(fe || {}), pe = /* @__PURE__ */ ((e) => (e[e.ES3 = 0] = "ES3", e[e.ES5 = 1] = "ES5", e[e.ES2015 = 2] = "ES2015", e[e.ES2016 = 3] = "ES2016", e[e.ES2017 = 4] = "ES2017", e[e.ES2018 = 5] = "ES2018", e[e.ES2019 = 6] = "ES2019", e[e.ES2020 = 7] = "ES2020", e[e.ESNext = 99] = "ESNext", e[e.JSON = 100] = "JSON", e[e.Latest = 99] = "Latest", e))(pe || {}), me = /* @__PURE__ */ ((e) => (e[e.Classic = 1] = "Classic", e[e.NodeJs = 2] = "NodeJs", e))(me || {}), he = class {
	constructor(e, t, n, r, i) {
		this._onDidChange = new c(), this._onDidExtraLibsChange = new c(), this._extraLibs = /* @__PURE__ */ Object.create(null), this._removedExtraLibs = /* @__PURE__ */ Object.create(null), this._eagerModelSync = !1, this.setCompilerOptions(e), this.setDiagnosticsOptions(t), this.setWorkerOptions(n), this.setInlayHintsOptions(r), this.setModeConfiguration(i), this._onDidExtraLibsChangeTimeout = -1;
	}
	get onDidChange() {
		return this._onDidChange.event;
	}
	get onDidExtraLibsChange() {
		return this._onDidExtraLibsChange.event;
	}
	get modeConfiguration() {
		return this._modeConfiguration;
	}
	get workerOptions() {
		return this._workerOptions;
	}
	get inlayHintsOptions() {
		return this._inlayHintsOptions;
	}
	getExtraLibs() {
		return this._extraLibs;
	}
	addExtraLib(e, t) {
		let n;
		if (n = t === void 0 ? `ts:extralib-${Math.random().toString(36).substring(2, 15)}` : t, this._extraLibs[n] && this._extraLibs[n].content === e) return { dispose: () => {} };
		let r = 1;
		return this._removedExtraLibs[n] && (r = this._removedExtraLibs[n] + 1), this._extraLibs[n] && (r = this._extraLibs[n].version + 1), this._extraLibs[n] = {
			content: e,
			version: r
		}, this._fireOnDidExtraLibsChangeSoon(), { dispose: () => {
			let e = this._extraLibs[n];
			e && e.version === r && (delete this._extraLibs[n], this._removedExtraLibs[n] = r, this._fireOnDidExtraLibsChangeSoon());
		} };
	}
	setExtraLibs(e) {
		for (let e in this._extraLibs) this._removedExtraLibs[e] = this._extraLibs[e].version;
		if (this._extraLibs = /* @__PURE__ */ Object.create(null), e && e.length > 0) for (let t of e) {
			let e = t.filePath || `ts:extralib-${Math.random().toString(36).substring(2, 15)}`, n = t.content, r = 1;
			this._removedExtraLibs[e] && (r = this._removedExtraLibs[e] + 1), this._extraLibs[e] = {
				content: n,
				version: r
			};
		}
		this._fireOnDidExtraLibsChangeSoon();
	}
	_fireOnDidExtraLibsChangeSoon() {
		this._onDidExtraLibsChangeTimeout === -1 && (this._onDidExtraLibsChangeTimeout = window.setTimeout(() => {
			this._onDidExtraLibsChangeTimeout = -1, this._onDidExtraLibsChange.fire(void 0);
		}, 0));
	}
	getCompilerOptions() {
		return this._compilerOptions;
	}
	setCompilerOptions(e) {
		this._compilerOptions = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(void 0);
	}
	getDiagnosticsOptions() {
		return this._diagnosticsOptions;
	}
	setDiagnosticsOptions(e) {
		this._diagnosticsOptions = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(void 0);
	}
	setWorkerOptions(e) {
		this._workerOptions = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(void 0);
	}
	setInlayHintsOptions(e) {
		this._inlayHintsOptions = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(void 0);
	}
	setMaximumWorkerIdleTime(e) {}
	setEagerModelSync(e) {
		this._eagerModelSync = e;
	}
	getEagerModelSync() {
		return this._eagerModelSync;
	}
	setModeConfiguration(e) {
		this._modeConfiguration = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(void 0);
	}
}, ge = ce, _e = {
	completionItems: !0,
	hovers: !0,
	documentSymbols: !0,
	definitions: !0,
	references: !0,
	documentHighlights: !0,
	rename: !0,
	diagnostics: !0,
	documentRangeFormattingEdits: !0,
	signatureHelp: !0,
	onTypeFormattingEdits: !0,
	codeActions: !0,
	inlayHints: !0
}, l = new he({
	allowNonTsExtensions: !0,
	target: 99
}, {
	noSemanticValidation: !1,
	noSyntaxValidation: !1,
	onlyVisible: !1
}, {}, {}, _e), ve = new he({
	allowNonTsExtensions: !0,
	allowJs: !0,
	target: 99
}, {
	noSemanticValidation: !0,
	noSyntaxValidation: !1,
	onlyVisible: !1
}, {}, {}, _e), ye = () => u().then((e) => e.getTypeScriptWorker()), be = () => u().then((e) => e.getJavaScriptWorker());
function u() {
	return import("./tsMode-D3VA81Iq.js");
}
a.onLanguage("typescript", () => u().then((e) => e.setupTypeScript(l))), a.onLanguage("javascript", () => u().then((e) => e.setupJavaScript(ve)));
//#endregion
//#region node_modules/monaco-editor/esm/vs/editor/internal/initialize.js
function xe() {
	return ee;
}
globalThis.MonacoEnvironment?.globalAPI && (globalThis.monaco = xe());
//#endregion
//#region node_modules/monaco-editor/esm/vs/editor/editor.api.js
var Se = /* @__PURE__ */ i({
	CancellationTokenSource: () => ae,
	Emitter: () => c,
	KeyCode: () => re,
	KeyMod: () => o,
	MarkerSeverity: () => e,
	MarkerTag: () => te,
	Position: () => ie,
	Range: () => t,
	Selection: () => s,
	SelectionDirection: () => oe,
	Token: () => n,
	Uri: () => r,
	editor: () => ne,
	languages: () => a
}), Ce = {}, d = {}, we = class e {
	static getOrCreate(t) {
		return d[t] || (d[t] = new e(t)), d[t];
	}
	constructor(e) {
		this._languageId = e, this._loadingTriggered = !1, this._lazyLoadPromise = new Promise((e, t) => {
			this._lazyLoadPromiseResolve = e, this._lazyLoadPromiseReject = t;
		});
	}
	load() {
		return this._loadingTriggered || (this._loadingTriggered = !0, Ce[this._languageId].loader().then((e) => this._lazyLoadPromiseResolve(e), (e) => this._lazyLoadPromiseReject(e))), this._lazyLoadPromise;
	}
};
function f(e) {
	let t = e.id;
	Ce[t] = e, a.register(e);
	let n = we.getOrCreate(t);
	a.registerTokensProviderFactory(t, { create: async () => (await n.load()).language }), a.onLanguageEncountered(t, async () => {
		let e = await n.load();
		a.setLanguageConfiguration(t, e.conf);
	});
}
//#endregion
//#region node_modules/monaco-editor/esm/vs/basic-languages/css/css.contribution.js
f({
	id: "javascript",
	extensions: [
		".js",
		".es6",
		".jsx",
		".mjs",
		".cjs"
	],
	firstLine: "^#!.*\\bnode",
	filenames: ["jakefile"],
	aliases: [
		"JavaScript",
		"javascript",
		"js"
	],
	mimetypes: ["text/javascript"],
	loader: () => import("./javascript-DRONxUCa.js")
}), f({
	id: "html",
	extensions: [
		".html",
		".htm",
		".shtml",
		".xhtml",
		".mdoc",
		".jsp",
		".asp",
		".aspx",
		".jshtm"
	],
	aliases: [
		"HTML",
		"htm",
		"html",
		"xhtml"
	],
	mimetypes: [
		"text/html",
		"text/x-jshtm",
		"text/template",
		"text/ng-template"
	],
	loader: () => import("./html-Ihv3up0O.js")
}), f({
	id: "css",
	extensions: [".css"],
	aliases: ["CSS", "css"],
	mimetypes: ["text/css"],
	loader: () => import("./css-C4rVu8Bf.js")
});
//#endregion
//#region node_modules/monaco-editor/esm/vs/language/html/monaco.contribution.js
var Te = class {
	constructor(e, t, n) {
		this._onDidChange = new c(), this._languageId = e, this.setOptions(t), this.setModeConfiguration(n);
	}
	get onDidChange() {
		return this._onDidChange.event;
	}
	get languageId() {
		return this._languageId;
	}
	get options() {
		return this._options;
	}
	get modeConfiguration() {
		return this._modeConfiguration;
	}
	setOptions(e) {
		this._options = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(this);
	}
	setModeConfiguration(e) {
		this._modeConfiguration = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(this);
	}
}, p = {
	format: {
		tabSize: 4,
		insertSpaces: !1,
		wrapLineLength: 120,
		unformatted: "default\": \"a, abbr, acronym, b, bdo, big, br, button, cite, code, dfn, em, i, img, input, kbd, label, map, object, q, samp, select, small, span, strong, sub, sup, textarea, tt, var",
		contentUnformatted: "pre",
		indentInnerHtml: !1,
		preserveNewLines: !0,
		maxPreserveNewLines: void 0,
		indentHandlebars: !1,
		endWithNewline: !1,
		extraLiners: "head, body, /html",
		wrapAttributes: "auto"
	},
	suggest: {},
	data: { useDefaultDataProvider: !0 }
};
function m(e) {
	return {
		completionItems: !0,
		hovers: !0,
		documentSymbols: !0,
		links: !0,
		documentHighlights: !0,
		rename: !0,
		colors: !0,
		foldingRanges: !0,
		selectionRanges: !0,
		diagnostics: e === h,
		documentFormattingEdits: e === h,
		documentRangeFormattingEdits: e === h
	};
}
var h = "html", Ee = "handlebars", De = "razor";
g(h, p, m(h)).defaults, g(Ee, p, m(Ee)).defaults, g(De, p, m(De)).defaults;
function Oe() {
	return import("./htmlMode-CSc8_ORr.js");
}
function g(e, t = p, n = m(e)) {
	let r = new Te(e, t, n), i, o = a.onLanguage(e, async () => {
		i = (await Oe()).setupMode(r);
	});
	return {
		defaults: r,
		dispose() {
			o.dispose(), i?.dispose(), i = void 0;
		}
	};
}
//#endregion
//#region node_modules/monaco-editor/esm/vs/language/css/monaco.contribution.js
var _ = class {
	constructor(e, t, n) {
		this._onDidChange = new c(), this._languageId = e, this.setOptions(t), this.setModeConfiguration(n);
	}
	get onDidChange() {
		return this._onDidChange.event;
	}
	get languageId() {
		return this._languageId;
	}
	get modeConfiguration() {
		return this._modeConfiguration;
	}
	get diagnosticsOptions() {
		return this.options;
	}
	get options() {
		return this._options;
	}
	setOptions(e) {
		this._options = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(this);
	}
	setDiagnosticsOptions(e) {
		this.setOptions(e);
	}
	setModeConfiguration(e) {
		this._modeConfiguration = e || /* @__PURE__ */ Object.create(null), this._onDidChange.fire(this);
	}
}, v = {
	validate: !0,
	lint: {
		compatibleVendorPrefixes: "ignore",
		vendorPrefix: "warning",
		duplicateProperties: "warning",
		emptyRules: "warning",
		importStatement: "ignore",
		boxModel: "ignore",
		universalSelector: "ignore",
		zeroUnits: "ignore",
		fontFaceProperties: "warning",
		hexColorLength: "error",
		argumentsInColorFunction: "error",
		unknownProperties: "warning",
		ieHack: "ignore",
		unknownVendorSpecificProperties: "ignore",
		propertyIgnoredDueToDisplay: "warning",
		important: "ignore",
		float: "ignore",
		idSelector: "ignore"
	},
	data: { useDefaultDataProvider: !0 },
	format: {
		newlineBetweenSelectors: !0,
		newlineBetweenRules: !0,
		spaceAroundSelectorSeparator: !1,
		braceStyle: "collapse",
		maxPreserveNewLines: void 0,
		preserveNewLines: !0
	}
}, y = {
	completionItems: !0,
	hovers: !0,
	documentSymbols: !0,
	definitions: !0,
	references: !0,
	documentHighlights: !0,
	rename: !0,
	colors: !0,
	foldingRanges: !0,
	diagnostics: !0,
	selectionRanges: !0,
	documentFormattingEdits: !0,
	documentRangeFormattingEdits: !0
}, ke = new _("css", v, y), Ae = new _("scss", v, y), je = new _("less", v, y);
function b() {
	return import("./cssMode-CokTs3pa.js");
}
a.onLanguage("less", () => {
	b().then((e) => e.setupMode(je));
}), a.onLanguage("scss", () => {
	b().then((e) => e.setupMode(Ae));
}), a.onLanguage("css", () => {
	b().then((e) => e.setupMode(ke));
});
//#endregion
//#region node_modules/monaco-editor/esm/vs/editor/editor.worker.js?worker
function Me(e) {
	return new Worker(new URL("../assets/editor.worker-BsqKV1DS.js", import.meta.url).href, { name: e?.name });
}
//#endregion
//#region node_modules/monaco-editor/esm/vs/language/typescript/ts.worker.js?worker
function Ne(e) {
	return new Worker(new URL("../assets/ts.worker-CYhxGg0r.js", import.meta.url).href, { name: e?.name });
}
//#endregion
//#region node_modules/monaco-editor/esm/vs/language/html/html.worker.js?worker
function Pe(e) {
	return new Worker(new URL("../assets/html.worker-CO5LvJpF.js", import.meta.url).href, { name: e?.name });
}
//#endregion
//#region node_modules/monaco-editor/esm/vs/language/css/css.worker.js?worker
function Fe(e) {
	return new Worker(new URL("../assets/css.worker-niORQtzO.js", import.meta.url).href, { name: e?.name });
}
self.MonacoEnvironment = { getWorker(e, t) {
	return t === "typescript" || t === "javascript" ? new Ne() : t === "html" || t === "handlebars" || t === "razor" ? new Pe() : t === "css" || t === "scss" || t === "less" ? new Fe() : new Me();
} }, window.monaco = Se;
//#endregion
//#region tutorial-official/js/example-editor.js
var Ie = /* @__PURE__ */ i({
	getCurrentSourceTokens: () => K,
	initializeExampleEditor: () => $e,
	openSource: () => U,
	showEditorWorkspace: () => Y,
	showPreviewOnly: () => J
}), x = 760, S = .42, C = 320, Le = 420, Re = 360, ze = 6, Be = 20, Ve = 500, w = "geondt-example-runner", He = "geondt-example-console", Ue = [
	"javascript",
	"html",
	"css"
], We = ["api"], Ge = {
	main: "javascript",
	ui: "javascript",
	javascript: "javascript",
	html: "html",
	css: "css"
}, Ke = {
	javascript: "js",
	html: "html",
	css: "css"
}, qe = 150, Je = 50, Ye = 300, Xe = 120, T, E, D, O = "javascript", k, A = "", j = !1, M = !1, N = /* @__PURE__ */ new Map(), P, Ze = !1, F = 0, I = {
	matchCase: !1,
	regex: !1
}, L = 0, Qe = !1, R = [], z = -1, B = 0;
function $e(e) {
	if (P = e, D = { ...e.source }, Reflect.set(window, "getExampleSourceTokens", K), tt(D), ot(), window.innerWidth < x) {
		Mt();
		return;
	}
	at(), et().catch((e) => {
		console.warn("GeOnDT 타입 자동완성을 초기화하지 못했습니다.", e);
	});
}
async function et() {
	let e = P?.config?.monacoTypesUrl;
	if (!e) return;
	let t = le;
	if (!t?.javascriptDefaults) throw Error("Monaco Entry Module에서 TypeScript 언어 API를 찾을 수 없습니다.");
	t.javascriptDefaults.setDiagnosticsOptions({
		noSemanticValidation: !0,
		noSyntaxValidation: !1,
		onlyVisible: !1
	});
	let n = await fetch(new URL(e, document.baseURI).href);
	if (!n.ok) throw Error(`타입 선언 번들을 불러올 수 없습니다: ${n.status}`);
	let r = await n.json(), i = Array.isArray(r?.libs) ? r.libs : [];
	i.length !== 0 && (t.javascriptDefaults.setCompilerOptions({
		allowNonTsExtensions: !0,
		allowJs: !0,
		checkJs: !1,
		target: t.ScriptTarget.Latest,
		module: t.ModuleKind.ESNext,
		moduleResolution: t.ModuleResolutionKind.NodeJs,
		skipLibCheck: !0,
		baseUrl: "file:///",
		paths: r?.compilerPaths && typeof r.compilerPaths == "object" ? r.compilerPaths : {}
	}), t.javascriptDefaults.setExtraLibs(i.map((e) => ({
		filePath: String(e.filePath),
		content: String(e.content)
	}))));
}
function tt(e) {
	let t = document.querySelector(".editor-tabs");
	if (!t) return;
	let n = nt(e), r = n.length > 0 ? n : ["javascript"], i = r.includes("main") ? "main" : r[0];
	t.querySelectorAll("[data-code-tab]").forEach((e) => e.remove());
	let a = t.querySelector("[data-editor-action=\"run\"]");
	r.forEach((e) => {
		let n = document.createElement("button");
		n.type = "button", n.setAttribute("role", "tab"), n.dataset.codeTab = e, n.setAttribute("aria-selected", String(e === i)), n.textContent = V(e), t.insertBefore(n, a);
	}), O = i;
}
function V(e) {
	let t = Array.isArray(D?.entries) ? D.entries.find((t) => t.id === e) : void 0;
	return String(t?.label || (e === "javascript" ? "JavaScript" : e.toUpperCase()));
}
function nt(e) {
	return e.format === "manifest" && Array.isArray(e.entries) ? e.entries.filter((e) => e.editable !== !1 && !We.includes(e.id)).map((e) => e.id) : Ue.filter((t) => Object.prototype.hasOwnProperty.call(e, t));
}
function rt(e, t) {
	let n = Array.isArray(e.entries) ? e.entries.find((e) => e.id === t) : void 0;
	return String(n?.language || Ge[t] || "plaintext");
}
function it(e) {
	let t = Ke[e];
	return t ? `.${t}` : "";
}
function at() {
	let e = window.monaco;
	e.editor.defineTheme("geondt-glass-dark", {
		base: "vs-dark",
		inherit: !0,
		rules: [],
		colors: {
			"editor.background": "#132735",
			"editor.foreground": "#dceef7",
			"editorLineNumber.foreground": "#648395",
			"editorLineNumber.activeForeground": "#c6eaf8",
			"editor.selectionBackground": "#315f7b",
			"editor.inactiveSelectionBackground": "#274b61"
		}
	});
	let t = nt(D), n = t.length > 0 ? t : ["javascript"];
	E = new Map(n.map((t) => {
		let n = rt(D, t);
		return [t, e.editor.createModel(String(D[t] || ""), n, e.Uri.parse(`inmemory://geondt-example/${t}${it(n)}`))];
	})), T = e.editor.create(document.getElementById("monaco-editor"), {
		model: E.get(O),
		theme: "geondt-glass-dark",
		automaticLayout: !1,
		fontFamily: "Cascadia Code, Consolas, monospace",
		fontSize: 13,
		lineHeight: 20,
		minimap: { enabled: !1 },
		scrollBeyondLastLine: !1,
		tabSize: 4,
		insertSpaces: !0,
		wordWrap: "on",
		padding: { top: 10 }
	}), T.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyCode.Enter, q), T.addCommand(window.monaco.KeyMod.CtrlCmd | window.monaco.KeyMod.Shift | window.monaco.KeyCode.KeyF, () => W(!0)), E.forEach((e) => {
		e.onDidChangeContent(gt);
	}), window.requestAnimationFrame(() => T.layout());
}
function ot() {
	document.getElementById("example-editor").addEventListener("click", (e) => {
		let t = e.target.closest("[data-editor-action]");
		if (t) {
			st(t.dataset.editorAction);
			return;
		}
		let n = e.target.closest("[data-code-tab]");
		n && H(n.dataset.codeTab);
	}), document.querySelector("[data-console-clear]").addEventListener("click", Et), document.querySelector("[data-console-close]").addEventListener("click", () => Z(!1)), window.addEventListener("message", yt), window.addEventListener("resize", jt), kt(), ct(), window.addEventListener("beforeunload", (e) => {
		M && (e.preventDefault(), e.returnValue = "");
	}), window.addEventListener("unhandledrejection", Nt), window.addEventListener("pagehide", (e) => {
		e.persisted || Pt();
	});
}
function st(e) {
	if (e === "run") {
		let e = wt();
		St(), q(), e && Z(!0);
	}
	e === "reset" && xt(), e === "search" && lt(), e === "console" && Z(!wt()), e === "viewer" && (k ? J() : typeof window.closeExampleEditorWorkspace == "function" && window.closeExampleEditorWorkspace());
}
function H(e) {
	if (!T || !E.has(e) || e === O) return;
	N.set(O, T.saveViewState()), O = e, T.setModel(E.get(e));
	let t = N.get(e);
	t && T.restoreViewState(t), T.focus(), document.querySelectorAll("[data-code-tab]").forEach((t) => {
		t.setAttribute("aria-selected", String(t.dataset.codeTab === e));
	});
}
function U(e, t = {}) {
	if (!T || !E?.has(e)) return !1;
	H(e);
	let n = E.get(e), r = n.getLineCount(), i = Math.max(1, Math.min(Number(t.startLine) || 1, r)), a = Math.max(i, Math.min(Number(t.endLine) || i, r)), o = {
		startLineNumber: i,
		startColumn: 1,
		endLineNumber: a,
		endColumn: n.getLineMaxColumn(a)
	};
	return T.setSelection(o), T.revealRangeInCenter(o), t.focus !== !1 && T.focus(), !0;
}
function ct() {
	let e = document.getElementById("editor-search"), t = document.getElementById("editor-search-input"), n = document.getElementById("editor-search-results");
	e && t && n && (t.addEventListener("input", ut), t.addEventListener("keydown", (e) => {
		if (e.key === "Escape") {
			e.preventDefault(), W(!1);
			return;
		}
		e.key === "Enter" && (e.preventDefault(), ht(e.shiftKey ? -1 : 1));
	}), e.querySelectorAll("[data-search-option]").forEach((e) => {
		e.addEventListener("click", () => {
			let t = e.dataset.searchOption;
			t === "matchCase" && (I.matchCase = !I.matchCase), t === "regex" && (I.regex = !I.regex), e.setAttribute("aria-pressed", String(t === "regex" ? I.regex : I.matchCase)), G();
		});
	}), e.querySelector("[data-search-close]").addEventListener("click", () => W(!1)), n.addEventListener("click", (e) => {
		let t = e.target.closest("[data-search-index]");
		t && mt(Number(t.dataset.searchIndex));
	}), document.addEventListener("keydown", (e) => {
		if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || String(e.key).toLowerCase() !== "f") return;
		let t = document.getElementById("example-editor");
		t && !t.hidden && (e.preventDefault(), W(!0));
	}, !0));
}
function W(e) {
	let t = document.getElementById("editor-search"), n = document.querySelector("[data-editor-action=\"search\"]");
	if (!t || !n) return;
	if (t.hidden = !e, n.setAttribute("aria-expanded", String(e)), !e) {
		T?.focus();
		return;
	}
	let r = document.getElementById("editor-search-input"), i = T?.getSelection();
	i && i.startLineNumber === i.endLineNumber && !i.isEmpty() && (r.value = T.getModel().getValueInRange(i)), r.focus(), r.select(), G();
}
function lt() {
	let e = document.getElementById("editor-search");
	e && W(e.hidden);
}
function ut() {
	window.clearTimeout(L), L = window.setTimeout(G, qe);
}
function G() {
	let e = document.getElementById("editor-search-input"), t = document.getElementById("editor-search-summary"), n = document.getElementById("editor-search-results");
	if (!e || !t || !n) return;
	R = [], z = -1, n.replaceChildren(), t.classList.remove("is-error");
	let r = e.value;
	if (!E || r.length === 0) {
		t.textContent = "검색어를 입력하세요.";
		return;
	}
	if (I.regex) try {
		new RegExp(r);
	} catch (e) {
		t.classList.add("is-error"), t.textContent = `정규식을 해석하지 못했습니다: ${e instanceof Error ? e.message : String(e)}`;
		return;
	}
	let i = [], a = 0, o = !1;
	try {
		for (let [e, t] of E) {
			if (a >= Ye) {
				o = !0;
				break;
			}
			let n = Math.min(Je, Ye - a), s = t.findMatches(r, !1, I.regex, I.matchCase, null, !1, n + 1);
			s.length !== 0 && (s.length > n && (s.length = n, o = !0), a += s.length, i.push({
				tab: e,
				matches: s
			}));
		}
	} catch (e) {
		t.classList.add("is-error"), t.textContent = `검색 중 오류가 발생했습니다: ${e instanceof Error ? e.message : String(e)}`;
		return;
	}
	if (i.length === 0) {
		t.textContent = "검색 결과가 없습니다.";
		return;
	}
	dt(n, i), t.textContent = `${i.length}개 탭에서 ${R.length}건${o ? " 이상" : ""} 찾았습니다.`;
}
function dt(e, t) {
	let n = document.createDocumentFragment();
	for (let e of t) {
		let t = document.createElement("p");
		t.className = "editor-search-group", t.setAttribute("role", "presentation"), t.textContent = `${V(e.tab)} (${e.matches.length})`, n.append(t);
		for (let t of e.matches) {
			let r = R.length;
			R.push({
				tab: e.tab,
				range: t.range
			}), n.append(ft(r, e.tab, t.range));
		}
	}
	e.replaceChildren(n);
}
function ft(e, t, n) {
	let r = document.createElement("button");
	r.type = "button", r.className = "editor-search-item", r.dataset.searchIndex = String(e), r.setAttribute("role", "option"), r.setAttribute("aria-selected", "false"), r.title = `${V(t)} · ${n.startLineNumber}행`;
	let i = document.createElement("span");
	i.className = "editor-search-line", i.textContent = String(n.startLineNumber);
	let a = document.createElement("span");
	return a.className = "editor-search-text", pt(a, E.get(t).getLineContent(n.startLineNumber), n), r.append(i, a), r;
}
function pt(e, t, n) {
	let r = t.length - t.trimStart().length, i = t.trimStart().slice(0, Xe), a = Math.max(0, n.startColumn - 1 - r), o = n.endLineNumber === n.startLineNumber ? Math.max(a, n.endColumn - 1 - r) : i.length, s = document.createElement("mark");
	s.textContent = i.slice(a, o), e.append(document.createTextNode(i.slice(0, a)), s, document.createTextNode(i.slice(o))), t.trimStart().length > Xe && e.append(document.createTextNode("…"));
}
function mt(e) {
	if (!T || e < 0 || e >= R.length) return;
	z = e, document.getElementById("editor-search-results").querySelectorAll("[data-search-index]").forEach((t) => {
		let n = Number(t.dataset.searchIndex) === e;
		t.classList.toggle("is-active", n), t.setAttribute("aria-selected", String(n)), n && t.scrollIntoView({ block: "nearest" });
	});
	let t = R[e];
	H(t.tab), T.setSelection(t.range), T.revealRangeInCenter(t.range), document.getElementById("editor-search").hidden || document.getElementById("editor-search-input").focus();
}
function ht(e) {
	R.length !== 0 && mt(((z < 0 ? e > 0 ? -1 : 0 : z) + e + R.length) % R.length);
}
function K() {
	let e = Array.isArray(D?.entries) ? D.entries : [];
	return se(e.map((e) => ({
		...e,
		content: E?.get(e.id)?.getValue() ?? e.content
	})));
}
function gt() {
	M = [...E.keys()].some((e) => E.get(e).getValue() !== String(D[e] || "")), document.getElementById("example-editor").classList.toggle("is-dirty", M);
}
function _t() {
	let e = D.format === "manifest" ? {
		format: "manifest-edited",
		runtime: D.runtime,
		imports: D.imports,
		dependencies: D.dependencies,
		assetBaseUrl: D.assetBaseUrl,
		entries: D.entries,
		helpHtml: String(D.helpHtml || ""),
		commonUi: D.commonUi || {}
	} : {
		railHtml: String(D.railHtml || ""),
		helpHtml: String(D.helpHtml || "")
	};
	if (Array.isArray(D.entries)) for (let t of D.entries) E.has(t.id) || (e[t.id] = String(D[t.id] ?? t.content ?? ""));
	E.forEach((t, n) => {
		e[n] = t.getValue();
	});
	try {
		e.sourceTokens = K();
	} catch (t) {
		e.sourceTokens = {}, e.sourceTokenError = t instanceof Error ? t.message : String(t), console.warn("Source Token을 해석하지 못해 API Help Source 이동을 비활성화합니다.", t), Tt("warn", e.sourceTokenError);
	}
	return e;
}
function q() {
	if (!T || window.innerWidth < x) return;
	Et(), Z(!1), A = bt(), k?.remove(), k = void 0, j = !1;
	let e = document.createElement("iframe");
	e.className = "preview-frame", e.title = `${P.metadata.title} 미리보기`, e.src = new URL(P.config.runnerUrl, document.baseURI).href, e.setAttribute("allow", "fullscreen"), document.getElementById("preview-frame-container").replaceChildren(e), k = e;
}
function vt() {
	k && j && k.contentWindow.postMessage({
		channel: w,
		type: "run",
		runId: A,
		title: P.metadata.title,
		source: _t()
	}, window.location.origin === "null" ? "*" : window.location.origin);
}
function yt(e) {
	if (!k || e.source !== k.contentWindow || window.location.origin !== "null" && e.origin !== window.location.origin) return;
	let t = e.data;
	if (t) {
		if (t.channel === w && t.type === "ready") {
			j = !0, vt(), X(!0);
			return;
		}
		if (t.channel === w && t.type === "toggle-editor") {
			document.getElementById("example-editor").classList.contains("is-preview-only") ? Y() : J();
			return;
		}
		if (t.channel === w && t.type === "open-source") {
			Y(), U(String(t.sourceId || ""), t.options || {}) || Tt("warn", `Code Editor Source를 찾을 수 없습니다: ${String(t.sourceId || "")}`);
			return;
		}
		t.channel === He && t.runId === A && (Tt(t.level, t.message), t.level === "error" && Z(!0));
	}
}
function bt() {
	return window.crypto && typeof window.crypto.randomUUID == "function" ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function xt() {
	(!M || window.confirm("원본 코드로 초기화를 진행하시겠습니까?")) && (E.forEach((e, t) => e.setValue(String(D[t] || ""))), N = /* @__PURE__ */ new Map(), M = !1, document.getElementById("example-editor").classList.remove("is-dirty"), k && q());
}
function St() {
	let e = document.getElementById("example-editor");
	e.classList.remove("console-only"), e.classList.add("has-preview"), e.classList.remove("is-preview-only"), Ze ||= (Ot(), !0), window.requestAnimationFrame(() => {
		let e = document.getElementById("editor-layout"), t = document.getElementById("editor-pane").getBoundingClientRect().width;
		$(t || e.clientWidth * S);
	});
}
function J() {
	if (window.innerWidth < x) {
		let e = new URL(window.location.href);
		e.searchParams.delete("editor"), window.location.assign(e.href);
		return;
	}
	Z(!1), document.getElementById("example-editor").classList.add("is-preview-only"), Ct(!1), X(!1), k && k.focus();
}
function Ct(e) {
	let t = document.querySelector("[data-editor-edge-toggle]");
	if (!t) return;
	let n = e ? "코드 편집 접기" : "코드 편집 펼치기";
	t.title = n, t.setAttribute("aria-label", n), t.setAttribute("aria-pressed", String(e));
	let r = t.querySelector("[data-editor-edge-icon]");
	r && (r.textContent = e ? "◀" : "▶");
}
function Y() {
	document.getElementById("example-editor").classList.remove("is-preview-only"), Ct(!0), X(!0), window.requestAnimationFrame(() => {
		let e = document.getElementById("editor-layout"), t = document.getElementById("editor-pane").getBoundingClientRect().width;
		$(t || e.clientWidth * S), T && T.focus();
	});
}
function X(e) {
	k && j && k.contentWindow.postMessage({
		channel: w,
		type: "editor-state",
		editing: e
	}, window.location.origin === "null" ? "*" : window.location.origin);
}
function Z(e) {
	let t = document.getElementById("preview-console"), n = document.getElementById("example-editor");
	n.classList.toggle("console-only", e && !n.classList.contains("has-preview")), t.classList.toggle("open", e), t.setAttribute("aria-hidden", String(!e)), document.querySelector("[data-editor-action=\"console\"]").setAttribute("aria-expanded", String(e));
}
function wt() {
	return document.getElementById("preview-console").classList.contains("open");
}
function Tt(e, t) {
	let n = document.getElementById("preview-console-output"), r = n.querySelector(".console-empty");
	r && r.remove();
	let i = document.createElement("div");
	i.className = `console-entry console-${e}`;
	let a = document.createElement("b");
	a.textContent = e.toUpperCase();
	let o = document.createElement("pre");
	for (o.textContent = t, i.append(a, o), n.append(i); n.childElementCount > Ve;) n.firstElementChild.remove();
	Dt(), n.scrollTop = n.scrollHeight;
}
function Et() {
	let e = document.createElement("p");
	e.className = "console-empty", e.textContent = "실행 로그가 여기에 표시됩니다.", document.getElementById("preview-console-output").replaceChildren(e), Dt();
}
function Dt() {
	let e = document.querySelectorAll("#preview-console-output .console-entry").length;
	document.getElementById("preview-console-count").textContent = String(e);
}
function Ot() {
	let e = document.getElementById("editor-splitter"), t = document.getElementById("editor-layout");
	$(F || t.clientWidth * S), e.addEventListener("pointerdown", (t) => {
		e.setPointerCapture(t.pointerId), document.body.classList.add("is-resizing-editor");
	}), e.addEventListener("pointermove", (n) => {
		if (!e.hasPointerCapture(n.pointerId)) return;
		let r = t.getBoundingClientRect();
		$(n.clientX - r.left);
	}), e.addEventListener("pointerup", (t) => {
		e.hasPointerCapture(t.pointerId) && e.releasePointerCapture(t.pointerId), document.body.classList.remove("is-resizing-editor");
	}), e.addEventListener("keydown", (e) => {
		if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
		e.preventDefault();
		let t = document.getElementById("editor-pane").getBoundingClientRect().width;
		$(t + (e.key === "ArrowLeft" ? -20 : Be));
	});
}
function kt() {
	let e = document.getElementById("example-editor"), t = document.getElementById("editor-panel-resizer");
	F = e.getBoundingClientRect().width, Q(F), t.addEventListener("pointerdown", (e) => {
		t.setPointerCapture(e.pointerId), document.body.classList.add("is-resizing-editor");
	}), t.addEventListener("pointermove", (n) => {
		if (!t.hasPointerCapture(n.pointerId)) return;
		let r = e.getBoundingClientRect();
		Q(n.clientX - r.left);
	});
	let n = (e) => {
		t.hasPointerCapture(e.pointerId) && t.releasePointerCapture(e.pointerId), document.body.classList.remove("is-resizing-editor");
	};
	t.addEventListener("pointerup", n), t.addEventListener("pointercancel", n), t.addEventListener("keydown", (e) => {
		(e.key === "ArrowLeft" || e.key === "ArrowRight") && (e.preventDefault(), Q(F + (e.key === "ArrowLeft" ? -20 : Be)));
	});
}
function At() {
	T && !B && (B = window.requestAnimationFrame(() => {
		B = 0, T?.layout();
	}));
}
function Q(e) {
	let t = document.getElementById("example-editor"), n = document.getElementById("editor-panel-resizer"), r = Math.max(C, window.innerWidth - Re);
	F = Math.min(r, Math.max(C, e)), t.style.setProperty("--side-editor-width", `${F}px`), document.body.style.setProperty("--editor-pane-width", `${F}px`), n.setAttribute("aria-valuemin", String(C)), n.setAttribute("aria-valuemax", String(r)), n.setAttribute("aria-valuenow", String(Math.round(F))), At();
}
function $(e) {
	let t = document.getElementById("editor-layout"), n = document.getElementById("example-editor"), r = Math.max(C, t.clientWidth - Le - ze), i = Math.min(r, Math.max(C, e));
	F = i, t.style.gridTemplateColumns = `${i}px ${ze}px minmax(${Le}px, 1fr)`, n.style.setProperty("--editor-pane-width", `${i}px`), document.body.style.setProperty("--editor-pane-width", `${i}px`);
	let a = document.getElementById("editor-splitter");
	a.setAttribute("aria-valuemin", String(C)), a.setAttribute("aria-valuemax", String(r)), a.setAttribute("aria-valuenow", String(Math.round(i))), At();
}
function jt() {
	let e = document.getElementById("example-editor");
	if (e.hidden) return;
	if (window.innerWidth < x) {
		Mt();
		return;
	}
	document.getElementById("editor-mobile-notice").hidden = !0, document.getElementById("editor-layout").hidden = !1;
	let t = document.querySelector("[data-editor-action=\"search\"]");
	if (t && (t.disabled = !1), T && e.classList.contains("has-preview")) {
		let e = document.getElementById("editor-pane").getBoundingClientRect().width;
		$(e || document.getElementById("editor-layout").clientWidth * S);
	} else T && Q(F);
}
function Mt() {
	document.getElementById("editor-layout").hidden = !0, document.getElementById("editor-mobile-notice").hidden = !1, W(!1);
	let e = document.querySelector("[data-editor-action=\"search\"]");
	e && (e.disabled = !0);
}
function Nt(e) {
	if (!Qe) return;
	let t = e.reason, n = t && typeof t == "object" ? t.name : "", r = t && typeof t == "object" ? t.message : String(t || "");
	(n === "Canceled" || n === "CancellationError" || r === "Canceled") && e.preventDefault();
}
function Pt() {
	Qe = !0, window.clearTimeout(L), B && window.cancelAnimationFrame(B), R = [], T && T.dispose(), E && E.forEach((e) => e.dispose()), Reflect.get(window, "getExampleSourceTokens") === K && Reflect.deleteProperty(window, "getExampleSourceTokens");
}
//#endregion
export { K as getCurrentSourceTokens, $e as initializeExampleEditor, l as n, U as openSource, Y as showEditorWorkspace, J as showPreviewOnly, Ie as t };
