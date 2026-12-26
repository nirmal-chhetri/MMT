(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["http-methods-ref"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["GET","Safe · Idemp · Cache","Retrieve representation; no side effects or request body"],["HEAD","Safe · Idemp · Cache","Same as GET headers only; response body must be empty"],["POST","Non-safe · Non-idemp","Submit entity to create resource or trigger processing"],["PUT","Idempotent","Replace target resource entirely with request payload"],["PATCH","Non-idempotent","Apply partial modification to target resource (RFC 5789)"],["DELETE","Idempotent","Remove target resource"],["OPTIONS","Safe · Idempotent","Describe communication options / CORS preflight"],["CONNECT","Tunnel","Establish TCP tunnel through proxy (HTTPS)"],["TRACE","Safe · Idempotent","Loopback diagnostic test (typically disabled)"]];
  function lookup(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase().replace(/×/g, 'x');
    if (!q) return ROWS;
    const hits = ROWS.filter(r => r.join(' ').toLowerCase().replace(/×/g, 'x').includes(q));
    if (!hits.length) throw new Error(`No entry matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'Show all' ? ROWS : lookup(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return ["METHOD            FLAGS               RFC 9110 SEMANTICS", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "idempotent", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search HTTP method or property (GET, PATCH, safe, idempotent)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
