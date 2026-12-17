import { n as e, r as t, t as n } from "./chunks/example-source-token-CdCRXqED.js";
//#region tutorial-official/js/example-layerinfo.js
var r = globalThis.GeOnDT_Proxy_Prefix, i = Object.freeze({
	satellite: {
		name: "satellite",
		baseurl: "https://xdworld.vworld.kr/2d/Satellite/service/{z}/{x}/{-y}.jpeg",
		reverseY: !0
	},
	base: {
		name: "base",
		baseurl: "https://xdworld.vworld.kr/2d/Base/service/{z}/{x}/{-y}.png",
		reverseY: !0
	},
	hybrid: {
		name: "hybrid",
		baseurl: "https://xdworld.vworld.kr/2d/Hybrid/service/{z}/{x}/{-y}.png",
		reverseY: !0,
		transparent: !0
	},
	osm: {
		name: "osm",
		baseurl: "https://tile.openstreetmap.org/{z}/{x}/{-y}.png",
		reverseY: !0,
		transparent: !0
	},
	google: {
		name: "google",
		baseurl: "https://mt0.google.com/vt/lyrs=m&hl=en&x={x}&y={-y}&z={z}",
		reverseY: !0,
		transparent: !0
	}
}), a = Object.freeze({
	name: "Korea Terrain",
	baseurl: `${r}/data/height/Float4/DEM/Korean_peninsula/`,
	ext: ".umf",
	reverseY: !0,
	minlevel: 9,
	maxlevel: 15,
	useproxy: !1,
	interpolationheight: !0
}), o = `${r}/data/model-2.2-webp/seoul/`, s = Object.freeze({
	minlevel: 17,
	maxlevel: 17,
	useproxy: !1,
	compressmodel: !0,
	isShareMaterial: !1,
	makeU3FPackage: 1
}), c = Object.freeze({
	seoul_u3f: Object.freeze({
		name: "seoul_u3f",
		title: "서울 건물",
		baseurl: o,
		models: Object.freeze([
			"dobonggu",
			"dongdaemungu",
			"dongjakgu",
			"eunpyeonggu",
			"gangbukgu",
			"gangdonggu",
			"gangnamgu",
			"gangseogu",
			"geumcheongu",
			"gurogu",
			"gwanakgu",
			"gwangjingu",
			"jungnanggu",
			"mapogu",
			"nowongu",
			"seochogu",
			"seodaemungu",
			"seongbukgu",
			"seongdonggu",
			"songpagu",
			"yangcheongu",
			"yeongdeungpogu",
			"yeouido"
		]),
		options: s
	}),
	yeouido_u3f: Object.freeze({
		name: "yeouido_u3f",
		title: "여의도 건물",
		baseurl: o,
		models: Object.freeze(["yeouido"]),
		options: s
	})
});
Object.freeze([
	`${r}/dt-data/dem/DEM_4/Korean_peninsula/`,
	`${r}/dt-data/model-2.2-webp/`,
	`${r}/dt-data/component/`,
	`${r}/data/component/`,
	"https://3d.geon.kr/v1/"
]);
//#endregion
//#region tutorial-official/js/example-runtime.js
async function l(e, t = document.baseURI) {
	if (!e || e.format !== "manifest") return { ...e };
	let r = Array.isArray(e.sources) ? e.sources : [], i = {
		...e,
		assetBaseUrl: new URL(String(e.assetBaseUrl || "./"), t).href,
		helpHtml: String(e.helpHtml || ""),
		entries: []
	};
	i.entries = await Promise.all(r.map(async (e) => {
		if (!e || typeof e.url != "string") throw Error("Manifest Source URL이 올바르지 않습니다.");
		let n = new URL(e.url, t).href;
		if (typeof e.content == "string") return {
			...e,
			url: n,
			content: e.content
		};
		let r = new URL(n);
		r.searchParams.set("rawhtml", "1");
		let i = await fetch(r, { cache: "no-cache" });
		if (!i.ok) throw Error(`[${e.id}] 예제 소스를 불러오지 못했습니다: ${i.status}`);
		return {
			...e,
			url: n,
			content: await i.text()
		};
	}));
	for (let e of i.entries) i[e.id] = e.content;
	delete i.sourceTokenError;
	try {
		i.sourceTokens = n(i.entries);
	} catch (e) {
		let t = e instanceof Error ? e.message : String(e);
		i.sourceTokens = {}, i.sourceTokenError = `Source Token을 해석하지 못해 API Help Source 표시와 이동을 비활성화합니다.

${t}`, console.warn(i.sourceTokenError);
	}
	return i;
}
function u(e, t) {
	let n = String(e || "").trim();
	return !n || n.startsWith("#") || n.startsWith("/") || /^[a-z][a-z\d+.-]*:/i.test(n) || !n.startsWith("./") && !n.startsWith("../") && !n.startsWith("assets/") ? n : new URL(n.replace(/^\.\//, ""), t).href;
}
function d(e, t) {
	return String(e || "").replace(/\b(src|href|poster)=(['"])([^'"]+)\2/gi, (e, n, r, i) => `${n}=${r}${u(i, t)}${r}`);
}
function f(e, t) {
	return String(e || "").replace(/url\(\s*(['"]?)([^)'"\s]+)\1\s*\)/gi, (e, n, r) => `url(${n}${u(r, t)}${n})`);
}
var p = /* @__PURE__ */ new Map();
async function m(e, t = document.baseURI) {
	for (let n of e || []) {
		let e = new URL(n, t).href;
		if (!p.has(e)) {
			let t = new Promise((t, r) => {
				let i = document.createElement("script");
				i.src = e, i.async = !1, i.dataset.exampleDependency = n, i.addEventListener("load", t, { once: !0 }), i.addEventListener("error", () => {
					p.delete(e), r(/* @__PURE__ */ Error(`예제 의존성 스크립트를 불러오지 못했습니다: ${n}`));
				}, { once: !0 }), document.head.append(i);
			});
			p.set(e, t);
		}
		await p.get(e);
	}
}
async function h(e, t, n = (e) => String(e.url || "")) {
	let r = {};
	for (let i of e || []) {
		let e = (t || []).find((e) => e.id === i);
		if (!e || e.language !== "javascript") throw Error(`추가 Module Source를 찾을 수 없습니다: ${i}`);
		let a = n(e);
		if (!a) throw Error(`추가 Module URL을 찾을 수 없습니다: ${i}`);
		r[i] = await import(
			/* @vite-ignore */
			a
);
	}
	return r;
}
function g(e) {
	let t = document.createElement("template");
	t.innerHTML = String(e || "");
	let n = t.content.querySelector("[data-example-rail]"), r = n ? n.innerHTML : "";
	return n && n.remove(), {
		html: t.innerHTML,
		railHtml: r
	};
}
function _() {
	return Object.freeze({
		baseLayers: i,
		terrain: Object.freeze({ ...C() })
	});
}
function v(e) {
	let { root: t, rail: n } = e, r = t?.querySelector(".legacy-main-feature-panel"), i = (n ?? t?.ownerDocument)?.querySelector("[data-legacy-toggle-state]"), a = r?.ownerDocument.defaultView;
	if (!a || !(r instanceof HTMLElement) || !(i instanceof HTMLElement)) return null;
	let o = () => a.getComputedStyle(r).display !== "none", s = "";
	function c(e) {
		!e && r.contains(r.ownerDocument.activeElement) && i.focus({ preventScroll: !0 }), r.style.display !== "none" && (s = r.style.display), r.removeAttribute("aria-hidden"), r.style.display = e ? s : "none", e && !o() && (r.style.display = "block"), i.classList.toggle("active", e), i.setAttribute("aria-pressed", String(e));
	}
	function l({ toggleButton: e = !0, closeButton: t = !0 } = {}) {
		if (r.id && i.setAttribute("aria-controls", r.id), c(o()), !e && !t) return () => {};
		let n = new AbortController(), { signal: a } = n;
		return e && i.addEventListener("click", () => c(!o()), { signal: a }), t && r.addEventListener("click", (e) => {
			e.target instanceof Element && e.target.closest(".popup-exit") && c(!1);
		}, { signal: a }), () => n.abort();
	}
	return Object.freeze({
		bind: l,
		setOpen: c
	});
}
function y(e) {
	let t = Object.freeze({ ...e.elements });
	return Object.freeze({
		app: e.app,
		config: Object.freeze({ ...e.config }),
		layerInfo: _(),
		layers: Object.freeze({ ...e.layers }),
		elements: t,
		legacyPanel: v(t),
		modules: Object.freeze({ ...e.modules }),
		sources: Object.freeze([...e.sources || []]),
		sourceTokens: Object.freeze({ ...e.sourceTokens }),
		runtime: Object.freeze({ ...e.runtime }),
		apiHelp: e.apiHelp
	});
}
var b = 5e3, x = Object.freeze({ korea_terrain: ["korea_terrain", "Korea Terrain"] }), S = /* @__PURE__ */ new WeakMap();
function C() {
	return a;
}
function w(e) {
	return !e || typeof e.then != "function" ? Promise.resolve(e) : new Promise((t, n) => e.then(t, n));
}
async function T(e, t) {
	let n = w(e).catch((e) => {
		console.warn(`[tutorial:runtime] ${t} 초기 표시에 실패했습니다.`, e);
	}), r;
	try {
		await Promise.race([n, new Promise((e) => {
			r = setTimeout(e, b);
		})]);
	} finally {
		r && clearTimeout(r);
	}
}
function E(e) {
	return x[e] || [e];
}
function D(e, t) {
	if (e && typeof e.getLayerByName == "function") for (let n of E(t)) {
		let t = e.getLayerByName(n);
		if (t) return t;
	}
}
function O(e, t) {
	return typeof e?.getName == "function" ? String(e.getName()) : e?.options && typeof e.options.name == "string" ? e.options.name : t === "korea_terrain" ? "Korea Terrain" : t;
}
function ee(e) {
	let t = globalThis.layers;
	if (t && typeof t == "object") {
		for (let n of E(e)) if (t[n]) return t[n];
	}
}
function k(e, t) {
	let n = (Array.isArray(e?.baseLayers) ? e.baseLayers : []).find((e) => e && typeof e == "object" && String(e.preset || e.name || "") === t);
	if (n?.options && typeof n.options == "object") return n.options;
	let r = (Array.isArray(e?.layers?.available) ? e.layers.available : []).find((e) => e && typeof e == "object" && String(e.preset || e.name || "") === t);
	return r?.options && typeof r.options == "object" ? r.options : {};
}
function A(e) {
	let t = (Array.isArray(e?.layers?.available) ? e.layers.available : []).find((e) => e && typeof e == "object" && ["korea_terrain", "Korea Terrain"].includes(String(e.preset || e.name || ""))), n = t?.options && typeof t.options == "object" ? t.options : {}, r = e?.terrain?.options && typeof e.terrain.options == "object" ? e.terrain.options : {};
	return {
		...n,
		...r
	};
}
function j(e) {
	if (typeof e?.layers?.base == "string") return e.layers.base;
	let t = Array.isArray(e?.layers?.available) ? e.layers.available : [], n = t.find((e) => e && typeof e == "object" && e.base === !0);
	if (n) return String(n.preset || n.name || "");
	let r = t.find((e) => {
		let t = typeof e == "string" ? e : e?.preset || e?.name;
		return t && t !== "korea_terrain" && t !== "Korea Terrain";
	});
	if (r) return typeof r == "string" ? r : String(r.preset || r.name || "");
	let i = Array.isArray(e?.baseLayers) ? e.baseLayers : [], a = i.find((e) => e && typeof e == "object" && e.base === !0) || i[0];
	return typeof a == "string" ? a : a && typeof a == "object" ? String(a.preset || a.name || "") : "satellite";
}
async function M(e, t, n = {}) {
	let r = t === "Korea Terrain" ? "korea_terrain" : t, o = D(e, r);
	if (o) return { layer: o };
	if (!e || typeof e != "object") throw TypeError("Runtime 레이어를 생성할 GeOnDT 앱이 필요합니다.");
	let s = S.get(e);
	if (s || (s = /* @__PURE__ */ new Map(), S.set(e, s)), s.has(r)) return s.get(r);
	let c = (async () => {
		let t = ee(r);
		if (t && typeof t.create == "function") {
			t.layer || await w(t.create()), await w(t.ready || t.layer?.ready);
			let n = D(e, r) || t.layer;
			if (n) return { layer: n };
		}
		let o = globalThis.Union3D || globalThis.GeOnDT, s;
		if (r === "korea_terrain") {
			let e = o?.terrain?.U3dHeightXYZLayer;
			if (typeof e != "function") throw Error("지형 레이어 생성자를 찾을 수 없습니다.");
			let t = A(n), r = {
				...C(),
				...t
			};
			r.maxLevel !== void 0 && (r.maxlevel = r.maxLevel, delete r.maxLevel), r.name = a.name, s = new e(r);
		} else {
			let e = i[r];
			if (!e) throw Error(`지원하지 않는 Base Layer preset입니다: ${r}`);
			let t = o?.image?.U3dImageXYZLayer;
			if (typeof t != "function") throw Error(`${r} 이미지 레이어 생성자를 찾을 수 없습니다.`);
			s = new t({
				...e,
				...k(n, r),
				name: e.name
			});
		}
		if (typeof e.addLayer != "function") throw Error(`${r} 레이어를 지도에 추가할 수 없습니다.`);
		return e.addLayer(s), { layer: D(e, r) || s };
	})();
	s.set(r, c);
	try {
		return await c;
	} finally {
		s.get(r) === c && s.delete(r);
	}
}
async function te(e, t, n, r = {}) {
	let i = t === "Korea Terrain" ? "korea_terrain" : t, a = D(e, i);
	if (!a && n && (a = (await M(e, i, r)).layer), !a || typeof e?.showLayer != "function") return !1;
	let o = O(a, i);
	return n && i !== "korea_terrain" && i === j(r) && typeof e.setNameBaseLayer == "function" && e.setNameBaseLayer(o), await w(e.showLayer(o, !!n)), !0;
}
var N = Object.freeze({
	longitude: 126.9395,
	latitude: 37.52,
	height: 450,
	duration: 2,
	pitch: 60
});
function P(e, t) {
	let { containername: n, ...r } = e?.app && typeof e.app == "object" ? e.app : {};
	return {
		...r,
		containername: t
	};
}
function F(e, t) {
	let n = t?.home && typeof t.home == "object" ? t.home : {};
	e.setHomePosition(n.longitude ?? N.longitude, n.latitude ?? N.latitude, n.height ?? N.height, n.duration ?? N.duration, n.pitch ?? N.pitch), e.updateHomePosition();
}
function I(e) {
	if (!Array.isArray(e)) throw TypeError("Runtime 자원 정리 단계는 배열이어야 합니다.");
	let t;
	return function() {
		return t || (t = (async () => {
			let t = [];
			for (let n of e) if (typeof n == "function") try {
				await n();
			} catch (e) {
				t.push(e);
			}
			if (t.length === 1) throw t[0];
			if (t.length > 1) throw AggregateError(t, "Runtime 자원 정리 중 오류가 발생했습니다.");
		})(), t);
	};
}
function L(e, t = {}) {
	let n = t.window || globalThis.window, r = t.root || n?.document || globalThis.document, i = t.services || {}, a = e?.help !== !1, o = e?.loading !== !1, s = (e) => typeof r?.querySelectorAll == "function" ? Array.from(r.querySelectorAll(e)) : [], c = (e) => typeof r?.querySelector == "function" ? r.querySelector(e) : void 0, l = i.togglePanel || n?.toggleExamplePanel, u = c("#load"), d = i.showLoading || (() => {
		u && (u.hidden = !1);
	}), f = i.hideLoading || (() => {
		u && (u.hidden = !0);
	});
	typeof l == "function" && l.call(n, "example-explanation", !1), s("[data-panel-target]").forEach((e) => {
		e.dataset.panelTarget === "example-explanation" && (e.hidden = !a, e.classList?.remove("active"), e.setAttribute("aria-expanded", "false"));
	});
	let p = c("#example-explanation");
	p && (p.hidden = !a, p.classList?.remove("open"), p.setAttribute("aria-hidden", "true")), o ? d() : f();
	let m = !1;
	return function() {
		m || (m = !0, f());
	};
}
function R(e) {
	if (e.layers && typeof e.layers == "object") {
		let t = Array.isArray(e.layers.available) ? e.layers.available : [], n = new Set(Array.isArray(e.layers.visible) ? e.layers.visible : []), r = j(e);
		return t.map((e) => typeof e == "string" ? { preset: e } : {
			...e,
			preset: String(e?.preset || e?.name || "")
		}).filter((e) => e.preset !== "korea_terrain" && e.preset !== "Korea Terrain").map((e) => ({
			...e,
			visible: e.visible ?? n.has(e.preset),
			base: e.preset === r
		}));
	}
	let t = Array.isArray(e.baseLayers) ? e.baseLayers : ["satellite"], n = j({
		...e,
		baseLayers: t
	});
	return t.map((e) => {
		let t = typeof e == "string" ? {
			preset: e,
			visible: !0
		} : {
			...e,
			preset: String(e?.preset || e?.name || "")
		};
		return {
			...t,
			base: t.preset === n
		};
	});
}
async function z(e, t) {
	t ||= {};
	let n = t.modelLayers === void 0 ? [] : t.modelLayers;
	if (!Array.isArray(n)) throw Error("runtime.modelLayers는 모델 preset 객체 배열이어야 합니다.");
	let r = /* @__PURE__ */ new Set();
	for (let e of n) {
		if (!e || typeof e != "object" || Array.isArray(e) || !Object.hasOwn(c, e.preset)) throw Error(`지원하지 않는 Model Layer preset입니다: ${e?.preset}`);
		if (e.visible !== void 0 && typeof e.visible != "boolean") throw Error("runtime.modelLayers의 visible은 true 또는 false여야 합니다.");
		if (r.has(e.preset)) throw Error(`중복된 Model Layer preset입니다: ${e.preset}`);
		r.add(e.preset);
	}
	let a = {}, o = [], s = R(t);
	for (let n of s) {
		let r = n.preset;
		if (!i[r]) throw Error(`지원하지 않는 Base Layer preset입니다: ${r}`);
		let { layer: s } = await M(e, r, n.options ? {
			...t,
			baseLayers: [{
				preset: r,
				options: n.options
			}]
		} : t), c = O(s, r);
		a[r] = s, n.base && typeof e.setNameBaseLayer == "function" && e.setNameBaseLayer(c), typeof e.showLayer == "function" && o.push(T(e.showLayer(c, n.visible !== !1), c));
	}
	let l = t?.layers && typeof t.layers == "object" ? t.layers : {}, u = Array.isArray(l.available) ? l.available.find((e) => {
		let t = typeof e == "string" ? e : e?.preset || e?.name;
		return t === "korea_terrain" || t === "Korea Terrain";
	}) : void 0, d = Array.isArray(l.available) ? !!u : void 0, f = t.terrain || {
		enabled: d ?? !0,
		preset: "korea"
	};
	if (f.enabled !== !1) {
		if (f.preset !== "korea") throw Error(`지원하지 않는 Terrain preset입니다: ${f.preset}`);
		let { layer: n } = await M(e, "korea_terrain", t), r = O(n, "korea_terrain");
		a.terrain = n, a.korea_terrain = n;
		let i = (u && typeof u == "object" && typeof u.visible == "boolean" ? u.visible : void 0) ?? (!Array.isArray(l.visible) || l.visible.some((e) => {
			let t = typeof e == "string" ? e : e?.preset || e?.name;
			return t === "korea_terrain" || t === "Korea Terrain";
		}));
		typeof e.showLayer == "function" && o.push(T(e.showLayer(r, i), r));
	}
	for (let t of n) {
		let { layer: n } = await B(e, t.preset);
		a[t.preset] = n, o.push(T(e.showLayer(n.getName(), t.visible !== !1), n.getName()));
	}
	return await Promise.all(o), a;
}
async function B(e, t) {
	let n = c[t], r = D(e, n.name);
	if (r) return { layer: r };
	let i = e.createGroupLayer({
		name: n.name,
		visible: !1,
		minlevel: n.options.minlevel,
		maxlevel: n.options.maxlevel
	});
	if (!i) throw Error(`${t} 모델 그룹 생성 실패`);
	let a = await Promise.allSettled(n.models.map(async (t) => {
		let r = e.create3DFModelLayer({
			...n.options,
			name: `${n.name}-${t}`,
			basename: t,
			baseurl: `${n.baseurl}${t}`
		});
		if (!r) throw Error(`${t} U3F 서브 레이어 생성 실패`);
		await new Promise((e, t) => {
			r.ready.then(() => {
				e();
			}).catch(t);
		}), i.addLayer(r);
	})), o = a.filter((e) => e.status === "rejected");
	return o.length && console.warn(`[tutorial:runtime] ${t}: ${o.length}/${a.length} 모델 로딩 실패`, o), { layer: i };
}
async function V(e, t, n, r = {}) {
	let i, a, o, s, c = !1, l = !1, u = r.setupModule, d = r.apiModule, f = e?.initialize, p = e?.dispose, m = t?.initializeUI, h = I([
		async () => {
			typeof s == "function" && await s();
		},
		async () => {
			typeof o == "function" && await o();
		},
		async () => {
			l && (typeof p == "function" ? await p.call(e, n, i) : i && typeof i.dispose == "function" && await i.dispose());
		},
		async () => {
			typeof a == "function" && await a();
		}
	]);
	try {
		if (typeof u?.setup == "function" && (a = await u.setup(n)), typeof f != "function") throw Error("main Source에 initialize export가 필요합니다.");
		c = typeof t?.initializeUIBeforeMain == "function", c && (o = await t.initializeUIBeforeMain(n)), i = await f.call(e, n), l = !0, !c && typeof m == "function" && (o = await m.call(t, n, i)), d?.apiHelp && typeof n.apiHelp?.register == "function" && (s = await n.apiHelp.register(d.apiHelp, n, i));
	} catch (e) {
		console.error("예제 초기화 중 오류가 발생해 일부 기능이 동작하지 않습니다.", e);
	}
	return {
		example: i,
		cleanup: h
	};
}
//#endregion
//#region tutorial-official/js/example-api-help.js
var ne = 12, H = 8, re = 120, U = "input, button, select, textarea, a[href], [tabindex]", W = "[data-api-help-toggle]", ie = "[data-api-help-toggle-state]", G = "[data-api-help-hint]", ae = 8e3, oe = 250;
function K() {
	try {
		let e = globalThis.top;
		if (e && e !== globalThis && typeof e.location?.href == "string") return e;
	} catch {}
	return globalThis;
}
function se() {
	return new URLSearchParams(K().location?.search || "").get("guide");
}
function ce(e) {
	let t = K(), n = t.history;
	if (typeof n?.replaceState != "function" || !t.location?.href) return;
	let r = new URL(t.location.href);
	r.searchParams.set("guide", e ? "1" : "0"), n.replaceState(null, "", r);
}
function q(e) {
	let n = e.root, r = e.tooltip, i = r.querySelector("[data-api-help-title]"), a = r.querySelector("[data-api-help-description]"), o = r.querySelector("[data-api-help-code]"), s = r.querySelector("[data-api-help-dynamic-section]"), c = r.querySelector("[data-api-help-source-section]"), l = r.querySelector("[data-api-help-source-location]"), u = r.querySelector("[data-api-help-source-code]"), d = r.querySelector("[data-api-help-source-error]"), f = {}, p, m, h, g, _, v, y = !1, b = se() !== "0", x = !1, S, C, w = !1, T = !1;
	function E(e, t) {
		e && [...e.matches("input, button, select, textarea, [tabindex]") ? [e] : [], ...Array.from(e.querySelectorAll("input, button, select, textarea, [tabindex]"))].forEach((e) => {
			let n = new Set(String(e.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean));
			t ? n.add(r.id) : n.delete(r.id), n.size ? e.setAttribute("aria-describedby", [...n].join(" ")) : e.removeAttribute("aria-describedby");
		});
	}
	function D() {
		window.clearTimeout(v), v = void 0, E(h, !1), r.hidden = !0, r.style.visibility = "", r.classList.remove("is-interactive"), h = void 0, g = void 0, _ = void 0;
	}
	function O() {
		let e = Object.keys(f).length > 0;
		n.querySelectorAll(W).forEach((t) => {
			t.hidden = !e, t.setAttribute("aria-checked", String(b)), t.title = b ? "API 도움말 끄기" : "API 도움말 켜기";
			let n = t.querySelector(ie);
			n && (n.textContent = b ? "ON" : "OFF");
		}), e ? M() : (T = !1, j());
	}
	function ee() {
		return b;
	}
	function k() {
		let e = n.querySelector(G);
		if (e) {
			if (n.querySelectorAll(W).forEach((e) => e.classList.toggle("is-hinted", w)), w || T) {
				window.clearTimeout(C), C = void 0, e.hidden = !1, e.classList.remove("is-leaving");
				return;
			}
			e.hidden || C !== void 0 || (e.classList.add("is-leaving"), C = window.setTimeout(() => {
				e.hidden = !0, e.classList.remove("is-leaving"), C = void 0;
			}, oe));
		}
	}
	function A(e) {
		T !== e && (T = e, k());
	}
	function j() {
		window.clearTimeout(S), S = void 0, w = !1, k();
	}
	function M() {
		x || (x = !0, ee() && n.querySelector(G) && (w = !0, k(), S = window.setTimeout(j, ae)));
	}
	function te(e) {
		b = !!e, b || D(), O(), ce(b);
	}
	function N(e) {
		let t = document.activeElement;
		return !e || !t || !e.contains(t) ? !1 : typeof t.matches == "function" && t.matches(":focus-visible");
	}
	function P() {
		window.clearTimeout(v), v = window.setTimeout(() => {
			h?.matches(":hover") || N(h) || r.matches(":hover") || N(r) || D();
		}, re);
	}
	function F() {
		window.clearTimeout(v), v = void 0;
	}
	function I() {
		if (!h || r.hidden) return;
		let e = h.getBoundingClientRect(), t = r.getBoundingClientRect(), n = document.documentElement.clientWidth, i = document.documentElement.clientHeight, a = e.right + ne, o = e.left - t.width - ne, s = a + t.width + H > n && o >= H, c = s ? o : a, l = e.top + e.height / 2 - t.height / 2, u = Math.max(H, n - t.width - H), d = Math.max(H, i - t.height - H), f = Math.max(H, Math.min(c, u)), p = Math.max(H, Math.min(l, d)), m = Math.max(14, Math.min(e.top + e.height / 2 - p, t.height - 14));
		r.classList.toggle("is-left", s), r.style.left = `${f}px`, r.style.top = `${p}px`, r.style.setProperty("--example-api-help-arrow-top", `${m}px`), r.style.visibility = "visible";
	}
	function L() {
		if (!h) return;
		let n = h.getAttribute("data-api-help");
		if (!n) {
			D();
			return;
		}
		let g = f[n];
		if (!g) {
			D();
			return;
		}
		i.textContent = String(g.title || n), a.textContent = String(g.description || "");
		let v = t(g), y = v === "dynamic" || v === "hybrid";
		if (s.hidden = !y, y) try {
			o.textContent = typeof g.getCode == "function" ? String(g.getCode(p, m) || "") : String(g.code || "");
		} catch (e) {
			console.error(`API Help 코드 생성 오류: ${n}`, e), o.textContent = "현재 상태의 API 코드를 생성하지 못했습니다.";
		}
		if (c.hidden = !0, d.hidden = !0, _ = void 0, v === "source" || v === "hybrid") try {
			let t = (typeof e.getSourceTokens == "function" ? e.getSourceTokens() : {})?.[g.source?.token];
			if (!t || t.sourceId !== g.source?.sourceId) throw Error("연결된 Source Token을 찾을 수 없습니다.");
			_ = t, l.textContent = `${t.label || t.file || t.sourceId} · lines ${t.startLine}-${t.endLine}`, u.textContent = String(t.code || ""), c.hidden = !1;
		} catch (e) {
			console.warn(`API Help Source Token 오류: ${n}`, e), d.textContent = e instanceof Error ? e.message : String(e), d.hidden = !1;
		}
		r.classList.toggle("is-interactive", !!(_ && typeof e.openSource == "function")), r.hidden = !1, r.style.visibility = "hidden", I();
	}
	function R(e) {
		if (!b || y || !(e instanceof Element)) return;
		let t = e.closest("[data-api-help]");
		t && n.contains(t) && f[t.getAttribute("data-api-help")] && (F(), h !== t && E(h, !1), h = t, g = z(e, t), E(t, !0), L());
	}
	function z(e, t) {
		let n = e.closest(U);
		if (n instanceof HTMLElement && t.contains(n)) return n;
		if (t instanceof HTMLElement && t.matches(U)) return t;
		let r = t.querySelector(U);
		return r instanceof HTMLElement ? r : void 0;
	}
	function B(e) {
		let t = e.target instanceof Element ? e.target.closest("[data-api-help]") : void 0, n = e.relatedTarget instanceof Node ? e.relatedTarget : null;
		e.target instanceof Element && e.target.closest(W) && A(!0), t && !t.contains(n) && R(e.target);
	}
	function V(e) {
		let t = e.relatedTarget instanceof Node ? e.relatedTarget : null, n = e.target instanceof Element ? e.target.closest(W) : void 0;
		n && !n.contains(t) && A(!1), !(!h || h.contains(t) || r.contains(t) || N(h) || N(r)) && P();
	}
	function K(e) {
		let t = e.relatedTarget instanceof Node ? e.relatedTarget : null;
		!h || h.contains(t) || r.contains(t) || h.matches(":hover") || r.matches(":hover") || P();
	}
	function q(e) {
		let t = e.relatedTarget instanceof Node ? e.relatedTarget : null;
		r.contains(t) || r.matches(":hover") || h?.matches(":hover") || N(h) || N(r) || P();
	}
	function J(t) {
		if (t.target instanceof Element && t.target.closest("[data-api-help-close]")) {
			le();
			return;
		}
		t.target instanceof Element && t.target.closest("[data-api-help-open-source]") && _ && typeof e.openSource == "function" && (e.openSource(String(_.sourceId), {
			startLine: Number(_.startLine),
			endLine: Number(_.endLine),
			token: String(_.id),
			focus: !0
		}), D());
	}
	function le() {
		let e = g;
		if (D(), e instanceof HTMLElement) {
			y = !0;
			try {
				e.focus({ preventScroll: !0 });
			} finally {
				y = !1;
			}
		}
	}
	function ue(e) {
		e.key === "Escape" && !r.hidden && D();
	}
	function Y(e) {
		e.target instanceof Node && r.contains(e.target) || D();
	}
	function de(e) {
		R(e.target);
	}
	function X(e) {
		h?.contains(e.target) && queueMicrotask(L);
	}
	function fe(e) {
		let t = e.target instanceof Element ? e.target.closest(W) : void 0;
		if (t && n.contains(t)) {
			j(), te(!b);
			return;
		}
		if (e.target instanceof Element && e.target.closest("[data-api-help]")) {
			R(e.target);
			return;
		}
		e.target instanceof Element && e.target.closest("[data-panel-close]") && D();
	}
	return n.addEventListener("mouseover", B), n.addEventListener("mouseout", V), n.addEventListener("focusin", de), n.addEventListener("focusout", K), n.addEventListener("input", X), n.addEventListener("change", X), n.addEventListener("click", fe), r.addEventListener("mouseout", q), r.addEventListener("mouseover", F), r.addEventListener("focusout", K), r.addEventListener("click", J), document.addEventListener("keydown", ue), document.addEventListener("scroll", Y, !0), window.addEventListener("resize", D), {
		register(e, t, n) {
			return f = e || {}, p = t, m = n, O(), function() {
				D(), f = {}, p = void 0, m = void 0, O();
			};
		},
		refresh: L,
		hide: D,
		setEnabled: te,
		dispose() {
			D(), window.clearTimeout(S), window.clearTimeout(C), n.removeEventListener("mouseover", B), n.removeEventListener("mouseout", V), n.removeEventListener("focusin", de), n.removeEventListener("focusout", K), n.removeEventListener("input", X), n.removeEventListener("change", X), n.removeEventListener("click", fe), r.removeEventListener("mouseout", q), r.removeEventListener("mouseover", F), r.removeEventListener("focusout", K), r.removeEventListener("click", J), document.removeEventListener("keydown", ue), document.removeEventListener("scroll", Y, !0), window.removeEventListener("resize", D);
		}
	};
}
//#endregion
//#region tutorial-official/js/example-favorite.js
var J = "geondt-example-favorites", le = "geondt-example-recent", ue = 6;
function Y(e) {
	try {
		let t = JSON.parse(localStorage.getItem(e) || "[]");
		return Array.isArray(t) ? t.filter((e) => typeof e == "string") : [];
	} catch {
		return [];
	}
}
function de(e, t) {
	try {
		localStorage.setItem(e, JSON.stringify(t));
	} catch {}
}
function X() {
	let e = globalThis.location?.pathname || "";
	return e.slice(e.lastIndexOf("/") + 1);
}
function fe(e) {
	e && de(le, [e, ...Y(le).filter((t) => t !== e)].slice(0, ue));
}
function pe({ root: e, exampleUrl: t }) {
	let n = e.querySelector("[data-example-favorite]");
	if (!n || !t) return { dispose() {} };
	function r(e) {
		n.classList.toggle("is-active", e), n.setAttribute("aria-pressed", String(e));
		let t = e ? "즐겨찾기 해제" : "즐겨찾기 추가";
		n.title = t, n.setAttribute("aria-label", t);
	}
	let i = () => {
		let e = Y(J), n = e.includes(t) ? e.filter((e) => e !== t) : [...e, t];
		de(J, n), r(n.includes(t));
	};
	return r(Y(J).includes(t)), n.hidden = !1, n.addEventListener("click", i), { dispose() {
		n.removeEventListener("click", i);
	} };
}
//#endregion
//#region tutorial-official/js/example-common-ui.js
var me = 2, he = 50, ge = 15e3, _e = 1e3, ve = [
	0,
	150,
	600,
	1500
], ye = [
	"satellite",
	"base",
	"hybrid",
	"osm",
	"google"
], be = Object.freeze({
	satellite: {
		title: "VWorld Satellite",
		description: "위성 영상 배경지도"
	},
	base: {
		title: "VWorld Base",
		description: "도로·행정 배경지도"
	},
	hybrid: {
		title: "VWorld Hybrid",
		description: "위성 영상과 라벨 결합"
	},
	osm: {
		title: "OpenStreetMap",
		description: "공개 도로·시설 배경지도"
	},
	google: {
		title: "Google",
		description: "Google 영상 배경지도"
	}
}), xe = Object.freeze({
	name: "korea_terrain",
	title: "전체 지형",
	description: "한반도 지형 고도 데이터"
}), Se = Object.freeze({
	home: {
		label: "홈 위치",
		content: "⌂"
	},
	north: {
		label: "정북 정렬",
		content: "<span class=\"compass-icon\" data-common-ui-compass><b>N</b></span>"
	},
	"zoom-in": {
		label: "확대",
		content: "＋"
	},
	"zoom-out": {
		label: "축소",
		content: "−"
	}
}), Ce = Object.freeze({
	mode: "band",
	0: "rgba(0,0,255, 0.5)",
	100: "rgba(0,255,0, 0.5)",
	200: "rgba(255,255,0, 0.5)",
	300: "rgba(255,149,40, 0.5)",
	400: "rgba(255,0,0, 0.5)"
}), we = Object.freeze([
	{
		height: 0,
		interval: 20,
		color: "#0000ff"
	},
	{
		height: 100,
		interval: 20,
		color: "#00ff00"
	},
	{
		height: 200,
		interval: 50,
		color: "#ffff00"
	},
	{
		height: 300,
		interval: 50,
		color: "#ff9528"
	},
	{
		height: 400,
		interval: 100,
		color: "#ff0000"
	}
]), Te = Object.freeze({
	opacity: .85,
	width: 3,
	fadeStart: 2e3,
	fadeEnd: 8e4
}), Z = Object.freeze({
	point: {
		label: "객체 선택 · 클릭 선택 중",
		title: "객체 선택 · 클릭 선택 중 (Space로 박스 선택)",
		icon: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5.5 3.6 18 11l-5.4 1.2 2.5 5.5-2.4 1.1-2.5-5.5-3.9 3.7z\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linejoin=\"round\"></path></svg>"
	},
	box: {
		label: "객체 선택 · 박스 선택 중",
		title: "객체 선택 · 박스 선택 중 (Space로 클릭 선택)",
		icon: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3.6\" y=\"5.4\" width=\"16.8\" height=\"13.2\" rx=\"1.6\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-dasharray=\"3.6 2.6\" stroke-linecap=\"round\"></rect></svg>"
	}
}), Ee = Object.freeze({
	label: "객체 선택",
	title: "객체 선택 · 켜 뒤 Space로 박스 선택"
}), De = Object.freeze(/* @__PURE__ */ new Set([
	"text",
	"search",
	"url",
	"tel",
	"email",
	"password",
	"number",
	"date",
	"datetime-local",
	"month",
	"week",
	"time",
	"checkbox",
	"radio",
	"button",
	"submit",
	"reset",
	"image",
	"file"
])), Oe = Object.freeze({
	lineColor: "#ff0000",
	overColor: "#ff0000",
	useGroundColor: !1,
	groundColor: "#94531A",
	useSkyColor: !1,
	skyColor: "#3282F6"
}), ke = Object.freeze([
	{
		key: "height",
		analysis: "Height",
		label: "고도 범례",
		description: "지형을 높이별 색으로 칠합니다",
		onDetail: "지형 색으로 확인하세요",
		title: "고도 범례 켜기/끄기",
		read: (e) => !!e.isHeightVisible?.(),
		write: (e, t) => e.setHeightVisible?.(t),
		icon: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3.6 19.2 9 9.4l3.5 5.2 2.6-3.4 5.3 8z\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\"></path></svg>"
	},
	{
		key: "contour",
		analysis: "Contour",
		label: "등고선",
		description: "일정한 고도마다 선을 그립니다",
		onDetail: "지형 위에 선이 나타납니다",
		title: "등고선 켜기/끄기",
		read: (e) => !!e.isTopoVisible?.(),
		write: (e, t) => e.drawHeight?.(t),
		icon: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M2.5 16.5c3-3.4 6-5.1 9-5.1s6 1.7 9 5.1M5.5 20c2.2-2.2 4.4-3.3 6.5-3.3s4.3 1.1 6.5 3.3M8.5 12.4C10 10.1 11.2 9 12 9s2 1.1 3.5 3.4\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path></svg>"
	},
	{
		key: "skyline",
		analysis: "SkyLine",
		label: "스카이라인",
		description: "하늘과 맞닿는 경계선을 그립니다",
		onDetail: "건물·지형의 윗선의 경계선이 나타탑니다.",
		title: "스카이라인 켜기/끄기",
		read: (e) => !!e.isActive?.(),
		write: (e, t) => t ? e.active?.() : e.deactive?.(),
		icon: "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M2.5 19.5V13.5H6.5V9H10.5V12.5H14.5V6.5H18V15H21.5V19.5\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\"></path><path d=\"M1.8 19.5h20.4\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".45\"></path></svg>"
	}
]);
function Ae(e) {
	let t = String(e), n = t.codePointAt(t.length - 1) ?? 0;
	return n < 44032 || n > 55203 || (n - 44032) % 28 == 0 ? "를" : "을";
}
function je(e) {
	return String(e ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\"", "&quot;").replaceAll("'", "&#39;");
}
function Me(e) {
	return typeof e == "string" ? e : !e || typeof e != "object" ? "" : String(e.preset || e.name || "");
}
function Ne(e = {}, t = {}) {
	let n = e.layers && typeof e.layers == "object" ? e.layers : {}, r = Array.isArray(n.available), i = r ? n.available.map((e) => ({
		name: Me(e),
		visible: e && typeof e == "object" && typeof e.visible == "boolean" ? e.visible : void 0
	})).filter((e) => e.name) : ye.map((e) => ({ name: e })), a = [...new Set(i.map((e) => e.name))], o = Array.isArray(e.baseLayers) ? e.baseLayers.map(Me).filter(Boolean) : [], s = new Set(Array.isArray(n.visible) ? n.visible.map(Me).filter(Boolean) : o.length > 0 ? o : ["satellite"]), l = j(e), u = t.imageLayerPanel !== !1, d = t.terrainLayerPanel !== !1, f = !r || a.includes("korea_terrain") || a.includes("Korea Terrain"), p = u ? a.filter((e) => be[e]).map((e) => {
		let t = i.find((t) => t.name === e) || {};
		return {
			name: e,
			...be[e],
			visible: t.visible ?? s.has(e),
			base: e === l
		};
	}) : [], m = i.find((e) => e.name === "korea_terrain" || e.name === "Korea Terrain")?.visible ?? (Array.isArray(n.visible) ? s.has("korea_terrain") || s.has("Korea Terrain") : e.terrain?.enabled !== !1), h = Array.isArray(e.mapTools) ? e.mapTools.filter((e) => Se[e]) : Object.keys(Se), g = t.zoomButtonSensitivity ?? e.commonUi?.zoomButtonSensitivity ?? 1;
	return {
		zoomButtonSensitivity: Number.isFinite(g) && g > 0 && g <= 1 ? g : 1,
		boxSelection: t.boxSelection !== !1 && e.commonUi?.boxSelection !== !1,
		imageLayerPanel: u,
		terrainLayerPanel: d,
		modelLayers: (Array.isArray(e.modelLayers) ? e.modelLayers : []).filter((e) => e && Object.hasOwn(c, e.preset)).map((e) => ({
			name: c[e.preset].name,
			title: c[e.preset].title ?? e.preset,
			description: "U3F 모델 레이어",
			visible: e.visible !== !1
		})),
		imageLayers: p,
		terrainLayers: d && f ? [{
			...xe,
			visible: m
		}] : [],
		mapTools: h,
		trackCamera: e.trackCamera === !0,
		cameraStatus: e.cameraStatus !== !1
	};
}
function Pe(e) {
	return e.map((e) => `<label class="common-layer-option">
            <input type="checkbox" data-common-layer-name="${je(e.name)}"${e.visible ? " checked" : ""}>
            <span><strong>${je(e.title)}</strong><small>${je(e.description)}</small></span>
            <b data-common-layer-state>${e.visible ? "준비 중" : "생성 전"}</b>
        </label>`).join("\n");
}
function Fe(e) {
	let t = [], n = [];
	e.imageLayerPanel && e.imageLayers.length > 0 && (t.push("<button class=\"rail-button\" type=\"button\" data-panel-target=\"common-image-layer-panel\" aria-controls=\"common-image-layer-panel\" aria-expanded=\"false\">\n            <span class=\"rail-icon common-image-layer-icon\" aria-hidden=\"true\"></span><span>배경지도</span>\n        </button>"), n.push(`<aside class="glass-panel example-panel common-layer-panel" id="common-image-layer-panel" data-common-ui-panel aria-hidden="true">
            <header class="panel-header">
                <div><span class="eyebrow">BACKGROUND MAP</span><h2>배경지도</h2></div>
                <button class="panel-close" type="button" data-panel-close="common-image-layer-panel" aria-label="배경지도 닫기">×</button>
            </header>
            <div class="panel-content">
                <p class="common-layer-description">여러 배경지도를 동시에 표시할 수 있습니다.</p>
                ${Pe(e.imageLayers)}
            </div>
        </aside>`)), e.terrainLayerPanel && e.terrainLayers.length > 0 && (t.push("<button class=\"rail-button\" type=\"button\" data-panel-target=\"common-terrain-layer-panel\" aria-controls=\"common-terrain-layer-panel\" aria-expanded=\"false\">\n            <span class=\"rail-icon common-terrain-layer-icon\" aria-hidden=\"true\"><img src=\"image/elevation_mountain_24dp.svg\" alt=\"\"></span><span>지형</span>\n        </button>"), n.push(`<aside class="glass-panel example-panel common-layer-panel" id="common-terrain-layer-panel" data-common-ui-panel aria-hidden="true">
            <header class="panel-header">
                <div><span class="eyebrow">ELEVATION LAYER</span><h2>지형 레이어</h2></div>
                <button class="panel-close" type="button" data-panel-close="common-terrain-layer-panel" aria-label="지형 레이어 닫기">×</button>
            </header>
            <div class="panel-content">
                <p class="common-layer-description">지도 표면에 적용할 고도 데이터를 설정합니다.</p>
                ${Pe(e.terrainLayers)}
                <label class="common-image-transparency">
                    <span>이미지 레이어 투명도 <output data-common-image-transparency-value>0%</output></span>
                    <input type="range" min="0" max="100" step="1" value="0" data-common-image-transparency aria-label="이미지 레이어 투명도" aria-valuetext="0% 투명" disabled>
                    <small data-common-image-transparency-note>0% 원래 영상 · 100% 완전 투명</small>
                </label>
            </div>
        </aside>`)), e.modelLayers?.length > 0 && (t.push("<button class=\"rail-button\" type=\"button\" data-panel-target=\"common-model-layer-panel\" aria-controls=\"common-model-layer-panel\" aria-expanded=\"false\">\n            <span class=\"rail-icon common-model-layer-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"><path d=\"m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10\"/></svg></span><span>모델</span>\n        </button>"), n.push(`<aside class="glass-panel example-panel common-layer-panel" id="common-model-layer-panel" data-common-ui-panel aria-hidden="true">
            <header class="panel-header">
                <div><span class="eyebrow">MODEL LAYER</span><h2>모델 레이어</h2></div>
                <button class="panel-close" type="button" data-panel-close="common-model-layer-panel" aria-label="모델 레이어 닫기">×</button>
            </header>
            <div class="panel-content">
                <p class="common-layer-description">지도에 표시할 모델을 켜거나 끕니다.</p>
                ${Pe(e.modelLayers)}
            </div>
        </aside>`)), e.trackCamera && t.push("<button class=\"rail-button\" type=\"button\" data-common-track-camera disabled>\n            <span class=\"rail-icon\" aria-hidden=\"true\">◉</span><span>촬영</span>\n        </button>");
	let r = e.mapTools.map((e) => {
		let t = Se[e];
		return `<button class="map-button" type="button" data-map-action="${e}" aria-label="${t.label}" title="${t.label}">${t.content}</button>`;
	}).join(""), i = e.boxSelection === !1 ? "객체 선택 · 클릭 선택" : Ee.title, a = `<div class="map-tools" aria-label="지도 조작"><button class="map-switch" type="button" data-api-help-toggle role="switch" aria-checked="true" aria-label="API 도움말" title="API 도움말 끄기" hidden>
            <span class="map-switch-label" aria-hidden="true">도움말</span><span class="map-switch-track" aria-hidden="true"></span><span class="map-switch-state" data-api-help-toggle-state aria-hidden="true">ON</span>
        </button>${`<button class="map-button map-select" type="button" data-common-select-toggle data-select-mode="off" aria-pressed="false" aria-label="${Ee.label}" title="${i}">
            ${Z.point.icon}
        </button>`}${r}<button class="map-button map-favorite" type="button" data-example-favorite aria-pressed="false" aria-label="즐겨찾기 추가" title="즐겨찾기 추가" hidden>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"></path></svg>
        </button><div class="map-switch-hint" data-api-help-hint role="status" hidden>
            <p>설정 항목에 마우스를 올리면 <b>해당 기능의 도움말</b>이 나타납니다.<br>끄면 마우스를 올려도 도움말이 표시되지 않습니다.</p>
        </div><div class="map-select-hint" data-common-select-hint role="status" hidden></div></div><div class="example-toast-stack" data-common-toast-stack aria-live="polite"></div><div class="post-tools" aria-label="후처리 설정">
            <div class="post-menu" data-post-menu hidden>
                <p class="post-menu-title">후처리</p>
                ${ke.map((e) => `<button class="post-menu-item" type="button" data-post-toggle="${e.key}" aria-pressed="false" title="${e.title}">
                    <span class="post-menu-icon" aria-hidden="true">${e.icon}</span>
                    <span class="post-menu-text">
                        <b>${e.label}</b>
                        <small>${e.description}</small>
                    </span>
                    <span class="post-menu-state" data-post-state aria-hidden="true">꺼짐</span>
                </button>`).join("")}
            </div>
            <button class="rail-button post-tool-trigger" type="button" data-post-menu-toggle aria-expanded="false" aria-haspopup="true" title="후처리 설정 열기">
                <!-- 가로로 겹친 렌즈 세 개는 필터를 뜻하는 표시로 널리 쓰입니다.
                     칸마다 처리를 다르게(빈 렌즈 / 채움 / 빗금) 두어 화면이 가공되어 나간다는
                     뜻이 모양만으로 읽힙니다. 그리는 순서가 뒤→앞이라 빈 렌즈가 맨 앞입니다.
                     반지름 6.3은 지름 9.6의 약 34%만 겹치는 간격입니다. 더 겹치게 하면
                     작은 크기에서 세 렌즈의 윤곽이 한 덩어리로 뭉개집니다.
                     위가 밝고 아래로 흐려지는 명암은 테두리에 주는데, 선 아이콘은
                     테두리가 먼저 눈에 들어와 면보다 그쪽이 크게 작용합니다.
                     id는 예제가 만드는 SVG와 겹치면 먼저 나온 쪽이 이겨 조용히 깨지므로
                     이 도구 전용 이름을 씁니다. -->
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <defs>
                    <linearGradient id="post-tool-front" x1="8.5" y1="7" x2="8.5" y2="19" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stop-color="currentColor" stop-opacity=".72"/>
                        <stop offset="100%" stop-color="currentColor" stop-opacity=".38"/>
                    </linearGradient>
                </defs>
            
                <!-- 뒤 -->
                <path
                    d="M11 4L18.5 3.4V14.2L11 14.8Z"
                    fill="currentColor"
                    fill-opacity=".08"
                    stroke="currentColor"
                    stroke-opacity=".42"
                    stroke-width="1.3"
                    stroke-linejoin="round"
                />
            
                <!-- 중간 -->
                <path
                    d="M8.1 6L15.6 5.4V16.2L8.1 16.8Z"
                    fill="currentColor"
                    fill-opacity=".16"
                    stroke="currentColor"
                    stroke-opacity=".65"
                    stroke-width="1.35"
                    stroke-linejoin="round"
                />
            
                <!-- 앞 / 최종 결과 -->
                <path
                    d="M5.2 8L12.7 7.4V18.2L5.2 18.8Z"
                    fill="url(#post-tool-front)"
                    stroke="currentColor"
                    stroke-width="1.45"
                    stroke-linejoin="round"
                />
            </svg>
            <span>후처리</span>
            </button>
        </div>`, o = e.cameraStatus ? "<footer class=\"camera-status\" aria-label=\"카메라 위치 상태\">\n            <span id=\"camera-position-status\" data-camera-position>위경도 --.---°, ---.---°</span>\n            <span id=\"camera-height-status\" data-camera-height>높이 ---.- m</span>\n            <span id=\"camera-angle-status\" data-camera-angle>각도 --°</span>\n        </footer>" : "";
	return {
		railHtml: t.join("\n"),
		panelHtml: n.join("\n"),
		toolsHtml: a,
		statusHtml: o
	};
}
function Ie(e = {}) {
	let t = e.center && typeof e.center == "object" ? e.center : {}, n = e.camera && typeof e.camera == "object" ? e.camera : {}, r = Number(e.azimuth || 0), i = (-r * 180 / Math.PI % 360 + 360) % 360;
	return {
		position: `위경도 ${Number(t.y || 0).toFixed(3)}°, ${Number(t.x || 0).toFixed(3)}°`,
		height: `높이 ${Number(e.height ?? n.z ?? 0).toFixed(1)} m`,
		angle: `각도 ${i.toFixed(0)}°`,
		compassRotation: -r
	};
}
function Q(e, t) {
	let n = {
		loading: "처리 중",
		visible: "표시 중",
		hidden: "숨김",
		missing: "생성 전",
		error: "오류",
		unavailable: "앱 없음"
	};
	e.disabled = t === "loading" || t === "unavailable";
	let r = e.closest(".common-layer-option");
	r && (r.dataset.layerState = t);
	let i = r?.querySelector("[data-common-layer-state]");
	i && (i.textContent = n[t]);
}
function Le(e, t) {
	return !e || (e.replaceChildren(), !t) ? [] : (e.insertAdjacentHTML("beforeend", t), Array.from(e.childNodes));
}
function Re(e = {}) {
	let { root: t = document, config: n = {}, commonUi: r = {} } = e, i = Ne(n, r), a = Fe(i), o = t.querySelector("[data-common-ui-rail]"), s = t.querySelector("[data-common-ui-panels]"), c = t.querySelector("[data-common-ui-tools]"), l = t.querySelector("[data-common-ui-status]"), u = [
		...Le(o, a.railHtml),
		...Le(s, a.panelHtml),
		...Le(c, a.toolsHtml),
		...Le(l, a.statusHtml)
	], d = o?.querySelector("[data-common-track-camera]"), f = /* @__PURE__ */ new Set(), p = /* @__PURE__ */ new WeakMap(), m, h = !1, g = 0, _, v, y, b;
	function x(e) {
		for (let t of [
			o,
			s,
			c,
			l
		]) {
			let n = t?.querySelector(e);
			if (n) return n;
		}
	}
	function S() {
		let e = m?.getImageLayers?.(), t = [];
		if (!Array.isArray(e)) return t;
		for (let n of e) typeof n?.getOpacity == "function" && typeof n?.setOpacity == "function" && (t.includes(n) || t.push(n));
		return t;
	}
	function C() {
		let e = x("[data-common-image-transparency]");
		if (!e) return;
		let t = S(), n = t[0]?.getOpacity();
		e.disabled = t.length === 0;
		let r = b ?? Math.round((1 - (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1)) * 100);
		if (b !== void 0) {
			let e = 1 - r / 100;
			for (let n of t) n.getOpacity() !== e && n.setOpacity(e);
		}
		e.value = String(r), e.setAttribute("aria-valuetext", r + "% 투명"), e.style.setProperty("--image-transparency-progress", r + "%"), x("[data-common-image-transparency-value]").textContent = r + "%", x("[data-common-image-transparency-note]").textContent = t.length ? "0% 원래 영상 · 100% 완전 투명" : "이미지 레이어가 준비되면 조절할 수 있습니다.";
	}
	function w(e) {
		if (h || !m) return;
		let t = e.target;
		if (!t?.matches?.("[data-common-image-transparency]") || !s?.contains(t)) return;
		let n = Number(t.value);
		if (Number.isFinite(n)) {
			b = Math.max(0, Math.min(100, Math.round(n)));
			try {
				C();
			} catch (e) {
				x("[data-common-image-transparency-note]").textContent = "이미지 레이어 투명도를 적용하지 못했습니다.", console.error("이미지 레이어 투명도 적용 오류:", e);
			}
		}
	}
	function T() {
		h || (s?.querySelectorAll("[data-common-layer-name]").forEach((e) => {
			let t = m ? D(m, e.dataset.commonLayerName) : void 0;
			if (!m) {
				e.checked = !1, Q(e, "unavailable");
				return;
			}
			if (!t) {
				e.checked = !1, Q(e, "missing");
				return;
			}
			let n = typeof t.getVisible == "function" ? !!t.getVisible() : e.checked;
			e.checked = n, Q(e, n ? "visible" : "hidden");
		}), C());
	}
	function E() {
		if (h || !m || typeof m.getCameraState != "function") return;
		let e = Ie(m.getCameraState()), t = x("[data-camera-position]"), n = x("[data-camera-height]"), r = x("[data-camera-angle]"), i = x("[data-common-ui-compass]");
		t && (t.textContent = e.position), n && (n.textContent = e.height), r && (r.textContent = e.angle), i && (i.style.transform = `rotate(${e.compassRotation}rad)`);
	}
	function O() {
		try {
			T();
		} catch {}
		E();
	}
	function ee() {
		f.forEach((e) => clearTimeout(e)), f.clear();
		for (let e of ve) {
			let t = setTimeout(() => {
				f.delete(t), T();
			}, e);
			f.add(t);
		}
	}
	function k() {
		if (!h) {
			if (!Array.from(s?.querySelectorAll("[data-common-ui-panel]") || []).some((e) => e.classList.contains("open") && e.getAttribute("aria-hidden") !== "true")) {
				y &&= (clearInterval(y), void 0);
				return;
			}
			try {
				T();
			} catch {}
			y ||= setInterval(k, _e);
		}
	}
	let A = {
		selector: void 0,
		on: !1,
		mode: "point"
	}, j = /* @__PURE__ */ new Set(), M = Object.freeze({
		point: i.boxSelection === !1 ? "마우스 <b>좌클릭</b>으로 객체를 선택합니다." : "마우스 <b>좌클릭</b>시 객체가 선택됩니다. <b>Space</b>를 누르면 박스 선택으로 바뀝니다.",
		box: "마우스를 <b>드래그</b>하면 범위 안의 객체가 선택됩니다. <b>Space</b>를 누르면 클릭 선택으로 돌아갑니다."
	});
	function N(e, n = "", r = 2600) {
		let i = t.querySelector("[data-common-toast-stack]");
		if (!i) return;
		let a = document.createElement("div");
		a.className = "example-toast";
		let o = document.createElement("b");
		if (o.textContent = e, a.appendChild(o), n) {
			let e = document.createElement("span");
			e.className = "example-toast-detail", e.textContent = n, a.appendChild(e);
		}
		for (i.appendChild(a); i.children.length > me;) i.firstElementChild?.remove();
		requestAnimationFrame(() => a.classList.add("is-visible"));
		let s = setTimeout(() => {
			j.delete(s), a.classList.remove("is-visible");
			let e = setTimeout(() => {
				j.delete(e), a.remove();
			}, 260);
			j.add(e);
		}, r);
		j.add(s);
	}
	function P(e) {
		let n = t.querySelector("[data-common-select-hint]");
		if (n) {
			if (!e) {
				n.hidden = !0, n.innerHTML = "";
				return;
			}
			n.innerHTML = e, n.hidden = !1;
		}
	}
	function F() {
		if (A.selector) return A.selector;
		let e = (globalThis.Union3D || globalThis.GeOnDT)?.select?.U3dSelect;
		if (!e || !m) return;
		let t = new e({ hover: { enabled: !0 } });
		return m.addSelect(t), t.on?.(e.EVENT.END, (e) => {
			let t = Array.isArray(e?.data) ? e.data : [];
			I(t), t.length && (console.log("[공통 선택]", t), N(`객체 ${t.length}개를 선택했습니다`, "콘솔에서 자세한 내용을 볼 수 있습니다"));
		}), A.selector = t, t;
	}
	function I(e) {
		let t = c?.closest("#example-viewer"), n = c?.ownerDocument?.defaultView?.CustomEvent;
		t && n && t.dispatchEvent(new n("geondt-object-selection", { detail: { objects: [...e] } }));
	}
	function L(e) {
		if (e) {
			let e = F();
			if (!e) {
				N("선택 기능을 시작하지 못했습니다", "지도가 다 그려진 뒤 다시 눌러 주세요");
				return;
			}
			A.mode = "point", e.setMode("point"), e.active(), A.on = !0, i.boxSelection !== !1 && document.addEventListener("keydown", V, !0), document.addEventListener("pointerdown", z, !0), B(document.activeElement) && document.activeElement?.blur(), P(M.point + "<br><small>예제에 자체 선택 기능이 있으면 함께 쓸 수 없습니다.</small>");
		} else {
			A.on = !1, I([]), document.removeEventListener("keydown", V, !0), document.removeEventListener("pointerdown", z, !0);
			let e = 0;
			try {
				e = A.selector?.getSelected?.().length ?? 0, A.selector?.deactive?.(), A.selector?.clear?.();
			} catch (e) {
				console.warn("[공통 선택] 선택을 정리하지 못했습니다.", e);
			}
			P(""), N("선택 기능을 껐습니다", e > 0 ? `선택된 객체 ${e}개를 해제했습니다` : "");
		}
		R();
	}
	function R() {
		let e = t.querySelector("[data-common-select-toggle]");
		if (!e) return;
		let n = A.on ? Z[A.mode] || Z.point : Ee;
		e.setAttribute("aria-pressed", String(A.on)), e.dataset.selectMode = A.on ? A.mode : "off", e.setAttribute("aria-label", n.label), e.setAttribute("title", i.boxSelection === !1 ? "객체 선택 · 클릭 선택" : n.title);
		let r = (A.on ? Z[A.mode] : Z.point)?.icon;
		r && e.innerHTML.trim() !== r && (e.innerHTML = r);
	}
	function z(e) {
		if (h || !A.on || !(e.target instanceof HTMLCanvasElement)) return;
		let t = document.activeElement;
		t && t !== document.body && B(t) && t.blur();
	}
	function B(e) {
		if (!e || typeof e.closest != "function") return !1;
		if (e.isContentEditable) return !0;
		let t = e.closest("input, textarea, select, [contenteditable=\"true\"], .monaco-editor");
		return t ? t.tagName !== "INPUT" || De.has(t.type) : !1;
	}
	function V(e) {
		if (h || !A.on || i.boxSelection === !1 || e.code !== "Space" && e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || B(e.target)) return;
		e.preventDefault();
		let t = A.mode === "point" ? "box" : "point";
		A.mode = t, A.selector?.setMode(t), R(), P(M[t]), N(t === "box" ? "박스 선택으로 바꿨습니다" : "클릭 선택으로 바꿨습니다", t === "box" ? "지도를 드래그해 범위를 지정하세요" : "지도에서 객체를 클릭하세요");
	}
	let ne = {
		height: !1,
		contour: !1,
		skyline: !1
	};
	function H(e) {
		let t = m?.getAnalysis?.(e.analysis);
		if (!t) return !1;
		try {
			return e.read(t);
		} catch {
			return !1;
		}
	}
	let re;
	function U(e) {
		return JSON.stringify(e?.getUserStyle?.() ?? null);
	}
	function W(e, t) {
		if (!ne[e]) {
			if (ne[e] = !0, e === "height") {
				if (U(t) !== re) return;
				t.setUserStyle?.(Ce);
				return;
			}
			if (e === "skyline") {
				t.setStyle?.({ ...Oe });
				return;
			}
			t.setTopoStyle?.(we.map((e) => ({ ...e }))), t.setTopoOpacity?.(Te.opacity), t.setTopoWidth?.(Te.width), t.setTopoFadeDistance?.(Te.fadeStart, Te.fadeEnd);
		}
	}
	function ie() {
		let e = 0;
		ke.forEach((n) => {
			let r = t.querySelector(`[data-post-toggle="${n.key}"]`), i = H(n);
			i && (e += 1), r?.setAttribute("aria-pressed", String(i));
			let a = r?.querySelector("[data-post-state]");
			a && (a.textContent = i ? "켜짐" : "꺼짐");
		});
		let n = t.querySelector("[data-post-menu-toggle]");
		n?.setAttribute("aria-pressed", String(e > 0)), n?.setAttribute("data-post-on-count", String(e));
	}
	function G(e) {
		let n = t.querySelector("[data-post-menu]"), r = t.querySelector("[data-post-menu-toggle]");
		if (!n || !r) return;
		let i = e === void 0 ? n.hidden : e;
		i && ie(), n.hidden = !i, r.setAttribute("aria-expanded", String(i)), i ? document.addEventListener("keydown", ae, !0) : document.removeEventListener("keydown", ae, !0);
	}
	function ae(e) {
		h || e.key !== "Escape" || (e.stopPropagation(), G(!1));
	}
	function oe(e) {
		let t = ke.find((t) => t.key === e);
		if (!t || !m) return;
		let n = m.getAnalysis?.(t.analysis);
		if (!n) {
			N(`${t.label} 기능을 찾지 못했습니다`, "이 예제의 앱에 해당 분석이 없습니다");
			return;
		}
		let r = m.getAnalysis?.("Height");
		if (r?.setHeightVisible?.(!!r.isHeightVisible?.()) === !1) {
			N("후처리가 아직 준비되지 않았습니다", "지도가 다 그려진 뒤 다시 눌러 주세요");
			return;
		}
		let i = !H(t);
		i && W(e, n), t.write(n, i), ie(), N(`${t.label}${Ae(t.label)} ${i ? "켰습니다" : "껐습니다"}`, i ? t.onDetail : "");
	}
	function K(e) {
		let t = e === "zoom-in";
		if (i.zoomButtonSensitivity === 1) {
			t ? m.zoomIn?.() : m.zoomOut?.();
			return;
		}
		let n = m.getMapControl?.(), r = n?.getFocalDistance?.(), a = m.getParam?.();
		if (!Number.isFinite(r) || r <= 0 || !a) return;
		let o = m.getZoomFromResolution?.(r);
		if (!Number.isFinite(o) || !Number.isFinite(a.maxZoomLevel) || !Number.isFinite(a.minZoomLevel) || t && o >= a.maxZoomLevel || !t && !m.getCamera?.()?.isOrthographicCamera && o <= a.minZoomLevel) return;
		let s = t ? 1 - .5 * i.zoomButtonSensitivity : 1 / (1 + i.zoomButtonSensitivity);
		t ? n.zoomIn?.(s) : n.zoomOut?.(s);
	}
	function se(e) {
		if (h || !e.target || typeof e.target.closest != "function") return;
		if (d?.contains(e.target) && !d.disabled) {
			m.isDisposed?.() || m.setCameraTrackMode(!0);
			return;
		}
		let t = e.target.closest("[data-common-select-toggle]");
		if (t && c?.contains(t)) {
			L(!A.on);
			return;
		}
		let r = e.target.closest("[data-post-menu-toggle]");
		if (r && c?.contains(r)) {
			G();
			return;
		}
		let i = e.target.closest("[data-post-toggle]");
		if (i && c?.contains(i)) {
			oe(i.dataset.postToggle);
			return;
		}
		e.target.closest(".post-tools") || G(!1);
		let a = e.target.closest("[data-map-action]");
		if (a && c?.contains(a) && m) {
			let e = a.dataset.mapAction;
			e === "north" && m.alignNorth?.(), (e === "zoom-in" || e === "zoom-out") && K(e), e === "home" && (typeof m.updateHomePosition == "function" ? m.updateHomePosition() : typeof m.flyTo == "function" && n.home && m.flyTo({
				x: n.home.longitude,
				y: n.home.latitude
			}, 2e3));
			return;
		}
		let l = e.target.closest("[data-panel-target^=\"common-\"]"), u = e.target.closest("[data-panel-close^=\"common-\"]");
		(l && o?.contains(l) || u && s?.contains(u)) && setTimeout(k, 0);
	}
	async function ce(e) {
		if (h || !e.target || typeof e.target.closest != "function") return;
		let t = e.target.closest("[data-common-layer-name]");
		if (!t || !s?.contains(t)) return;
		if (!m) {
			t.checked = !1, Q(t, "unavailable");
			return;
		}
		let r = (p.get(t) || 0) + 1;
		p.set(t, r), Q(t, "loading");
		try {
			if (await te(m, t.dataset.commonLayerName, t.checked, n), h || p.get(t) !== r) return;
			T();
		} catch (e) {
			if (h || p.get(t) !== r) return;
			t.checked = !1, Q(t, "error"), console.error(`${t.dataset.commonLayerName} 공통 레이어 처리 오류:`, e);
		}
	}
	t.addEventListener("click", se), t.addEventListener("change", ce), t.addEventListener("input", w);
	async function q(e) {
		if (h || !e) return !1;
		m !== e && (m?.off?.("change", E), m = e, b = void 0, m.on?.("change", E)), d && (d.disabled = typeof e.setCameraTrackMode != "function" || !e.isInitialized?.() || !!e.isDisposed?.());
		let t = m.getAnalysis?.("Height");
		return re = U(t), ie(), O(), ee(), !0;
	}
	function J(e = () => globalThis.app) {
		g += 1;
		let t = g, n = Date.now();
		return _ && clearTimeout(_), _ = void 0, v && v(!1), new Promise((r) => {
			v = r;
			let i = (e) => {
				v === r && (v = void 0, _ &&= (clearTimeout(_), void 0), r(e));
			}, a = async () => {
				if (h || t !== g) {
					i(!1);
					return;
				}
				try {
					let n = await e();
					if (h || t !== g) {
						i(!1);
						return;
					}
					if (n) {
						i(await q(n));
						return;
					}
				} catch {}
				if (Date.now() - n >= ge) {
					try {
						T();
					} finally {
						i(!1);
					}
					return;
				}
				_ = setTimeout(a, he);
			};
			a();
		});
	}
	function le() {
		if (!h) {
			h = !0, g += 1, t.removeEventListener("click", se), t.removeEventListener("change", ce), t.removeEventListener("input", w), document.removeEventListener("keydown", V, !0), document.removeEventListener("pointerdown", z, !0), document.removeEventListener("keydown", ae, !0), j.forEach((e) => clearTimeout(e)), j.clear();
			try {
				A.selector?.remove?.();
			} catch {}
			if (A.selector = void 0, A.on = !1, ke.forEach((e) => {
				try {
					let t = m?.getAnalysis?.(e.analysis);
					t && e.read(t) && e.write(t, !1);
				} catch {}
			}), m?.off?.("change", E), _ && clearTimeout(_), v) {
				let e = v;
				v = void 0, e(!1);
			}
			f.forEach((e) => clearTimeout(e)), f.clear(), y && clearInterval(y), y = void 0, u.forEach((e) => e.parentNode?.removeChild(e)), m = void 0;
		}
	}
	return {
		bind: q,
		connect: J,
		sync: O,
		dispose: le
	};
}
//#endregion
//#region tutorial-official/js/example-page.js
function ze(e) {
	let t = document.getElementById(e);
	if (!t) throw Error(`${e} 데이터를 찾을 수 없습니다.`);
	return JSON.parse(t.textContent || "{}");
}
var Be, Ve, He, Ue = 8e3, We = 250, $ = document.querySelector("[data-viewer-startup]");
function Ge() {
	return new Promise((e, t) => {
		if (!window.GeOnDT || typeof GeOnDT.ready != "function") {
			t(/* @__PURE__ */ Error("GeOnDT Runtime을 찾을 수 없습니다."));
			return;
		}
		GeOnDT.ready(e, $ ? t : void 0);
	});
}
async function Ke(t) {
	let n = t.assetBaseUrl || document.baseURI;
	e(document.getElementById("example-explanation"), t.sourceTokens);
	let r = g(d(t.html, n)), i = document.getElementById("viewer-example-rail"), a = document.createElement("div");
	a.id = "example-manifest-ui", a.innerHTML = r.html, i.innerHTML = r.railHtml, document.getElementById("example-viewer").append(a), document.getElementById("example-viewer-style").textContent = f(t.css, n), await m(Array.isArray(t.dependencies) ? t.dependencies : []), await Ge();
	let o = t.runtime || {}, s = new GeOnDT.U3dAPP(P(o, "map"));
	window.app = s, F(s, o);
	let c = L(o);
	et();
	let l = Re({
		root: document,
		config: o,
		commonUi: t.commonUi || {}
	}), u = X();
	fe(u);
	let p = pe({
		root: document,
		exampleUrl: u
	}), _, v, b = I([
		() => v?.(),
		() => _?.dispose(),
		() => p.dispose(),
		c,
		() => l.dispose(),
		() => s.dispose?.(),
		() => {
			window.app === s && (window.app = void 0);
		}
	]);
	try {
		let e = await z(s, o), r = t.entries || [], c = r.find((e) => e.id === "main")?.url, u = r.find((e) => e.id === "ui")?.url, d = r.find((e) => e.id === "setup")?.url, f = r.find((e) => e.id === "api")?.url;
		if (!c) throw Error("main Module URL을 찾을 수 없습니다.");
		let p = await h(t.imports, r);
		_ = q({
			root: document.getElementById("example-viewer"),
			tooltip: document.getElementById("example-api-help"),
			getSourceTokens() {
				let e = Reflect.get(window, "getExampleSourceTokens");
				if (typeof e == "function") return e();
				if (t.sourceTokenError) throw Error(String(t.sourceTokenError));
				return t.sourceTokens || {};
			},
			openSource(e, t) {
				let n = Reflect.get(window, "openExampleSource");
				return typeof n == "function" && n(e, t);
			}
		});
		let m = {
			async recreateApp(e) {
				let n = s.getContainer();
				if (l.dispose(), s.dispose(), n.replaceChildren(), s = e(), window.app = s, await z(s, o), s.isDisposed()) throw Error("앱 재생성이 중단되었습니다.");
				return l = Re({
					root: document,
					config: o,
					commonUi: t.commonUi || {}
				}), await l.bind(s), s;
			},
			showLoading() {
				document.getElementById("load").hidden = !1;
			},
			hideLoading() {
				document.getElementById("load").hidden = !0;
			},
			setLayerVisible(e, t) {
				return s.showLayer(e, t);
			},
			getSourceUrl(e) {
				return r.find((t) => t.id === e)?.url || "";
			},
			resolveAsset(e) {
				return new URL(String(e || "").replace(/^\.\//, ""), n).href;
			}
		}, g = y({
			app: s,
			config: o,
			layers: e,
			elements: {
				root: a,
				viewer: document.getElementById("example-viewer"),
				rail: i
			},
			modules: p,
			sources: r,
			sourceTokens: t.sourceTokens,
			runtime: m,
			apiHelp: _
		}), [x, S, C, w] = await Promise.all([
			import(
				/* @vite-ignore */
				c
),
			u ? import(
				/* @vite-ignore */
				u
) : void 0,
			d ? import(
				/* @vite-ignore */
				d
) : void 0,
			f ? import(
				/* @vite-ignore */
				f
) : void 0
		]), T = await V(x, S, g, {
			setupModule: C,
			apiModule: w
		});
		v = () => T.cleanup(), await l.bind(s), tt(), at(), it(), rt(), window.addEventListener("resize", rt), m.hideLoading(), $ && ($.hidden = !0), Ve = b, window.addEventListener("pagehide", () => Ve?.(), { once: !0 });
	} catch (e) {
		try {
			await b();
		} catch (e) {
			console.warn("Manifest 예제 초기화 실패 자원 정리 오류:", e);
		}
		throw e;
	}
}
function qe(e) {
	let t = document.getElementById("example-editor"), n = document.querySelector("[data-open-editor]");
	if (!t || !n) return;
	t.hidden = !e, document.body.classList.toggle("example-editor-open", e), n.classList.toggle("active", e), n.setAttribute("aria-pressed", String(e)), n.title = e ? "코드 편집 닫기" : "코드 편집 열기";
	let r = n.querySelector("[data-editor-toggle-label]");
	r && (r.textContent = e ? "코드 편집 닫기" : "코드 편집");
	let i = document.querySelector("[data-editor-edge-toggle]");
	if (i) {
		let t = e ? "코드 편집 닫기" : "코드 편집 열기";
		i.setAttribute("aria-pressed", String(e)), i.title = t, i.setAttribute("aria-label", t);
		let n = i.querySelector("[data-editor-edge-icon]");
		n && (n.textContent = e ? "◀" : "▶");
	}
	rt();
	let a = new URL(window.location.href);
	a.searchParams.set("editor", e ? "1" : "0"), window.history.replaceState(null, "", a);
}
async function Je() {
	if (qe(!0), !Be) {
		let e = window.__EXAMPLE_BUILD_CONFIG__;
		Be = import("./chunks/example-editor-D0Br15Ye.js").then((e) => e.t).then((t) => (t.initializeExampleEditor({
			source: window.__EXAMPLE_SOURCE__,
			metadata: window.__EXAMPLE_METADATA__,
			config: e
		}), t));
	}
	let e = await Be;
	return document.getElementById("example-editor").hidden || window.requestAnimationFrame(() => window.dispatchEvent(new Event("resize"))), e;
}
async function Ye(e, t = {}) {
	return (await Je()).openSource(e, t);
}
function Xe() {
	qe(!1);
}
function Ze() {
	let e = document.getElementById("example-editor");
	if (e?.classList.contains("has-preview")) {
		let t = e.classList.contains("is-preview-only");
		Be?.then((e) => {
			t ? e.showEditorWorkspace?.() : e.showPreviewOnly?.();
		});
		return;
	}
	if (!e || !e.hidden) {
		Xe();
		return;
	}
	Je().catch((e) => {
		console.error("코드 편집기 초기화 오류:", e), Xe();
	});
}
function Qe() {
	return new URLSearchParams(window.location.search).get("hint") !== "0";
}
function $e() {
	let e = document.getElementById("example-editor"), t = document.getElementById("editor-hint"), n = document.querySelector(".editor-close-button");
	if (!e || e.hidden || !t || !n) return;
	let r = document.querySelector(".editor-edge-toggle"), i = document.querySelector("[data-open-editor]"), a = document.getElementById("editor-shortcut-hint");
	t.hidden = !1, t.classList.remove("is-leaving"), a && (a.hidden = !1, a.classList.remove("is-leaving")), n.classList.add("is-hinted"), r?.classList.add("is-hinted"), i?.classList.add("is-hinted");
	let o = 0;
	function s() {
		window.clearTimeout(o), n.removeEventListener("click", s), r?.removeEventListener("click", s), i?.removeEventListener("click", s), n.classList.remove("is-hinted"), r?.classList.remove("is-hinted"), i?.classList.remove("is-hinted"), t.classList.add("is-leaving"), a?.classList.add("is-leaving"), window.setTimeout(() => {
			t.hidden = !0, t.classList.remove("is-leaving"), a && (a.hidden = !0, a.classList.remove("is-leaving"));
		}, We);
	}
	n.addEventListener("click", s), r?.addEventListener("click", s), i?.addEventListener("click", s), o = window.setTimeout(s, Ue);
}
function et() {
	if (typeof window.toggleExamplePanel != "function") return;
	let e = document.getElementById("viewer-example-rail")?.querySelector("[data-panel-target]");
	if (e?.dataset.initialOpen === "false") return;
	let t = e?.dataset.panelTarget;
	t && document.getElementById(t) && window.toggleExamplePanel(t, !0);
}
function tt() {
	let e = document.getElementById("viewer-example-rail")?.querySelector("[data-legacy-toggle-state]");
	e && e.getAttribute("aria-pressed") !== "true" && e.click();
}
var nt = "#example-viewer .example-panel, #example-viewer .explanation-panel, #analy-popup";
function rt() {
	let e = window.jQuery;
	if (typeof e != "function") return;
	let t = e(nt).filter(".ui-draggable");
	if (t.length === 0) return;
	let n = document.getElementById("example-editor"), r = n && !n.hidden ? Math.round(n.getBoundingClientRect().right) : 0;
	t.draggable("option", "containment", [
		r,
		0,
		window.innerWidth,
		window.innerHeight
	]);
}
function it() {
	let e = window.jQuery;
	if (typeof e != "function") return;
	let t = e("#example-viewer .example-panel, #example-viewer .explanation-panel").not(".ui-draggable");
	t.length !== 0 && typeof t.draggable == "function" && t.draggable({
		handle: ".panel-header",
		cancel: ".panel-close",
		scroll: !1
	});
}
function at() {
	let e = window.jQuery;
	if (typeof e != "function") return;
	let t = e("#analy-popup").not(".ui-draggable");
	t.length !== 0 && typeof t.draggable == "function" && t.draggable({
		handle: ".div-popup-control",
		cancel: ".popup-exit",
		scroll: !1
	});
}
async function ot() {
	let e = ze("example-metadata"), t = e.editor !== !1 && window.__EXAMPLE_EDITOR_MODE__;
	t && qe(!0);
	let n = await l(ze("example-source"));
	window.__EXAMPLE_SOURCE__ = n, window.__EXAMPLE_METADATA__ = e, window.openExampleEditorWorkspace = Je, Reflect.set(window, "openExampleSource", Ye), window.closeExampleEditorWorkspace = Xe, window.toggleExampleEditorWorkspace = Ze;
	let r = t ? Je().then(() => {
		Qe() && $e();
	}).catch((e) => console.error("코드 편집기 초기화 오류:", e)) : void 0;
	if (e.editor === !1 && (document.getElementById("example-editor").remove(), document.querySelector("[data-open-editor]")?.remove()), n.format === "manifest") await Ke(n);
	else {
		let e = document.createElement("script");
		e.id = "example-main", e.textContent = String(n.javascript || ""), document.body.append(e);
		let t = Re({
			root: document,
			config: n.runtime || {},
			commonUi: n.commonUi || {}
		});
		t.connect(() => window.app), He = I([() => t.dispose(), () => {
			let e = window.app;
			e?.dispose?.(), window.app === e && (window.app = void 0);
		}]), window.addEventListener("pagehide", () => He?.(), { once: !0 });
	}
	n.format !== "manifest" && et(), t && await r;
}
ot().catch((e) => {
	console.error("예제 페이지 초기화 오류:", e);
	let t = document.getElementById("load");
	if (t && (t.hidden = !0), $) {
		let e = $.querySelector("[data-viewer-startup-status]");
		e.setAttribute("role", "alert"), e.textContent = "3D 뷰어를 시작하지 못했습니다.", $.querySelector("img").hidden = !0;
		let t = $.querySelector("[data-viewer-startup-retry]");
		t.hidden = !1, t.addEventListener("click", () => window.location.reload(), { once: !0 });
	}
});
//#endregion
