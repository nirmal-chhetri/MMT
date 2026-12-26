(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["http-headers-ref"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const enc = new TextEncoder();
  const HEADERS = [
    ['Content-Security-Policy','Response','Security','Restricts resource origins, scripts, workers, and framing (frame-ancestors).'],
    ['Strict-Transport-Security','Response','Security','Forces HTTPS for the host (e.g., max-age=31536000; includeSubDomains).'],
    ['X-Content-Type-Options','Response','Security','Set to "nosniff" to block MIME-type sniffing.'],
    ['Referrer-Policy','Response','Security','Controls Referer header leakage (e.g., no-referrer, strict-origin-when-cross-origin).'],
    ['Permissions-Policy','Response','Security','Disables or scopes browser features like camera, microphone, geolocation.'],
    ['Cross-Origin-Opener-Policy','Response','Security','Isolates browsing context group (same-origin) to mitigate cross-origin leaks.'],
    ['Cross-Origin-Embedder-Policy','Response','Security','Requires cross-origin subresources to opt in via CORP/CORS (require-corp).'],
    ['Cross-Origin-Resource-Policy','Response','Security','Limits which origins may embed a resource (same-origin, same-site, cross-origin).'],
    ['Cache-Control','Both','Caching','Directives controlling browser and CDN caching (public, private, max-age, immutable, no-store).'],
    ['ETag','Response','Caching','Opaque version token for conditional requests with If-None-Match / 304 Not Modified.'],
    ['If-None-Match','Request','Caching','Sends cached ETag(s) so server returns 304 when unchanged.'],
    ['Last-Modified','Response','Caching','HTTP date of last resource modification for If-Modified-Since revalidation.'],
    ['Vary','Response','Caching','Lists request headers (e.g., Accept-Encoding) that affect cached response selection.'],
    ['Access-Control-Allow-Origin','Response','CORS','Origin(s) permitted to read cross-origin response bodies (* or exact origin).'],
    ['Access-Control-Allow-Methods','Response','CORS','HTTP methods permitted on CORS preflight responses.'],
    ['Access-Control-Allow-Headers','Response','CORS','Custom request headers allowed on CORS preflight responses.'],
    ['Origin','Request','CORS','Scheme, host, and port initiating a cross-origin or state-changing request.'],
    ['Authorization','Request','Auth','Carries client credentials (Bearer <token>, Basic <b64>).'],
    ['WWW-Authenticate','Response','Auth','Declares authentication scheme(s) required after 401 Unauthorized.'],
    ['Set-Cookie','Response','Auth','Sets browser cookie with Secure, HttpOnly, SameSite=Lax|Strict attributes.'],
    ['Cookie','Request','Auth','Sends stored HTTP cookies matching the request host and path.'],
    ['Content-Type','Both','Representation','Media type and charset of the body (e.g., application/json; charset=utf-8).'],
    ['Content-Length','Both','Framing','Exact decimal byte length of the HTTP message body.'],
    ['Content-Encoding','Both','Representation','Compression coding applied to the payload (gzip, br, zstd).'],
    ['Accept','Request','Negotiation','MIME types the client prefers in responses.'],
    ['Accept-Encoding','Request','Negotiation','Compression algorithms supported by the client (br, gzip, zstd).'],
    ['Accept-Language','Request','Negotiation','Preferred natural language tags (e.g., en-US,en;q=0.9).'],
    ['Location','Response','Redirect','Target URI for 3xx redirects or 201 Created resources.'],
    ['Retry-After','Response','Rate Limit','Seconds or HTTP date indicating when to retry after 429 or 503.'],
    ['Range','Request','Transfer','Requests partial byte range(s) (e.g., bytes=0-1023) for 206 Partial Content.'],
    ['User-Agent','Request','Client','Identifies client software and platform.'],
    ['Host','Request','Routing','Target domain name and optional port (required in HTTP/1.1).']
  ].map(([name, direction, category, summary]) => ({ name, direction, category, summary }));
  function lookupHeaders(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 1,024 byte limit.');
    const q = query.trim().toLowerCase();
    if (!q) return HEADERS;
    const terms = q.split(/\s+/);
    const hits = HEADERS.filter(h => terms.every(t => `${h.name} ${h.direction} ${h.category} ${h.summary}`.toLowerCase().includes(t)));
    if (!hits.length) throw new Error(`No HTTP header matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'All headers' ? HEADERS : lookupHeaders(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return list.map(h => `${h.name} [${h.direction} · ${h.category}]\n  ${h.summary}`).join('\n\n');
  }
  return { MAX_INPUT_BYTES, HEADERS, lookupHeaders, run, panelConfig: {
    sample: 'security', modes: ['Search', 'All headers', 'JSON'], code: true,
    placeholder: 'Search header name or category (csp, cors, caching, security)…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
