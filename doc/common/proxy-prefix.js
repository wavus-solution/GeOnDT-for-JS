globalThis.GeOnDT_Proxy_Prefix = "/dt-proxy";
globalThis.GeOnDT_Proxy = (function createBrowserDataProxy(dataProxySources, legacyJspAvailable, bimPathPattern) {
    const bimPath = new RegExp(bimPathPattern);

    /**
     * 등록된 데이터 원본 URL을 현재 사이트의 절대 프록시 URL로 변환한다.
     * @param {string|URL} value 완성된 데이터 URL
     * @param {string} pageOrigin 현재 사이트의 원점
     * @returns {string} 프록시 URL 또는 입력 주소
     */
    function resolveDataProxyUrl(value, pageOrigin) {
        const original = String(value);
        if (!URL.canParse(original, pageOrigin)) return original;
        const source = new URL(original, pageOrigin);
        if (source.username || source.password) return original;
        const route = dataProxySources.find(({origin, sourcePrefix, exact}) =>
            source.origin === origin && (exact
                ? source.pathname === sourcePrefix
                : source.pathname.startsWith(sourcePrefix) || source.pathname === sourcePrefix.slice(0, -1)));
        if (!route) return original;
        const pathname = route.proxyPrefix + source.pathname.slice(route.sourcePrefix.length);
        const encodedPath = pathname.replaceAll('(', '%28').replaceAll(')', '%29');
        if (/%2[89]/.test(encodedPath) && !bimPath.test(encodedPath)) return original;

        const proxyUrl = new URL(encodedPath, pageOrigin);
        proxyUrl.search = source.search;
        proxyUrl.hash = source.hash;
        return proxyUrl.href;
    }

    /** 등록된 데이터 URL이 바뀐 경우에만 레이어 옵션을 복사하고 JSP 프록시를 끈다. */
    function resolveDataProxyOptions(options, pageOrigin, keys = ['baseUrl', 'baseurl']) {
        let resolved = options;
        for (const key of keys) {
            if (typeof options[key] !== 'string') continue;
            const url = resolveDataProxyUrl(options[key], pageOrigin);
            if (url === options[key]) continue;
            if (resolved === options) resolved = {...options, useProxy: false, useproxy: false};
            resolved[key] = url;
        }
        return resolved;
    }

    /** JSP가 배포된 예제에서 외부 원본을 조회해야 할 때만 기존 접두사를 돌려준다. */
    function resolveLegacyJspPrefix(value, pageOrigin) {
        if (!legacyJspAvailable || !URL.canParse(value, pageOrigin)) return '';
        const url = new URL(value, pageOrigin);
        return (url.protocol === 'http:' || url.protocol === 'https:') && url.origin !== pageOrigin
            ? './proxy.jsp?url='
            : '';
    }

    return Object.freeze({resolveDataProxyOptions, resolveDataProxyUrl, resolveLegacyJspPrefix});
})([{"origin":"http://210.217.19.185:58089","sourcePrefix":"/geoserver/gwc/service/wmts","proxyPrefix":"/dt-proxy/geoserver/gwc/service/wmts","exact":true},{"origin":"https://dt-data.mappick.co.kr","sourcePrefix":"/ServiceData/","proxyPrefix":"/dt-proxy/dt-data/","exact":false},{"origin":"https://3d-dev.geon.kr","sourcePrefix":"/data/","proxyPrefix":"/dt-proxy/data/","exact":false}], true, "^/dt-proxy/data/bim(?:/(?:[A-Za-z0-9_.-]|%20|%2[89]|%[89a-fA-F][0-9a-fA-F])+)+(?:[?]|$)");
