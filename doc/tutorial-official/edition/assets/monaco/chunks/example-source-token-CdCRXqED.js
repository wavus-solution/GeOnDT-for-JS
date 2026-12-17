//#region tutorial-official/js/example-source-token.js
var e = /^[A-Za-z][\w-]*(?:\.[A-Za-z][\w-]*)+$/, t = "data-example-code-token", n = "data-example-code-state", r = /^\s*\/\/\s*@example-code:(start|end)\s+(\S+)\s*$/;
function i(e) {
	let t = e.filter((e) => e.trim()), n = t.length ? Math.min(...t.map((e) => e.match(/^\s*/)?.[0].length || 0)) : 0;
	return e.map((e) => e.trim() ? e.slice(n) : "").join("\n");
}
function a(t) {
	let n = {};
	for (let a of t || []) {
		if (a?.language !== "javascript") continue;
		let t = String(a.id || ""), o = String(a.path || ""), s = String(a.label || o || t), c = String(a.content || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split("\n"), l;
		for (let [a, u] of c.entries()) {
			let d = u.match(r);
			if (!d) {
				if (/^\s*\/\//.test(u) && u.includes("@example-code:")) throw Error(`[Example Code] Invalid marker:\n\n${o}:${a + 1}`);
				continue;
			}
			let [, f, p] = d;
			if (!e.test(p)) throw Error(`[Example Code] Invalid token ID:\n\n${p}`);
			if (f === "start") {
				if (l) throw Error(`[Example Code] Nested token is not supported:\n\nouter: ${l.id}\ninner: ${p}`);
				if (n[p]) throw Error(`[Example Code] Duplicate token:\n\n${p}`);
				l = {
					id: p,
					markerLine: a + 1
				};
				continue;
			}
			if (!l || l.id !== p) throw Error(`[Example Code] Unexpected end marker:\n\n${p}`);
			let m = i(c.slice(l.markerLine, a));
			if (!m.trim()) throw Error(`[Example Code] Empty token:\n\n${p}`);
			n[p] = {
				id: p,
				sourceId: t,
				file: o,
				label: s,
				startLine: l.markerLine + 1,
				endLine: a,
				code: m
			}, l = void 0;
		}
		if (l) throw Error(`[Example Code] Missing end marker:\n\n${l.id}`);
	}
	return n;
}
function o(e) {
	let t = String(e?.mode || "");
	if (t === "source" || t === "dynamic" || t === "hybrid") return t;
	let n = !!e?.source, r = typeof e?.getCode == "function" || Object.prototype.hasOwnProperty.call(e || {}, "code");
	return n && r ? "hybrid" : n ? "source" : "dynamic";
}
function s(e, r) {
	let i = e?.querySelectorAll?.(`[${t}]`);
	if (!i) return 0;
	let a = 0;
	for (let e of i) {
		let i = String(e.getAttribute(t) || ""), o = String(e.getAttribute("data-example-code-source") || ""), s = r?.[i];
		if (!s || o && s.sourceId !== o) {
			e.textContent = `[Example Code] 현재 Source에서 Token을 찾을 수 없습니다: ${i}`, e.setAttribute(n, "missing");
			continue;
		}
		e.textContent = String(s.code || ""), e.removeAttribute(n), a += 1;
	}
	return a;
}
//#endregion
export { s as n, o as r, a as t };
