(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["curl-to-fetch"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  function tokenizeShell(src) {
    const cleaned = src.replace(/\\\r?\n/g, ' ').trim();
    const tokens = [];
    let cur = '', q = null, inTok = false;
    for (let i = 0; i < cleaned.length; i++) {
      const c = cleaned[i];
      if (q) {
        if (q === '"' && c === '\\' && i + 1 < cleaned.length) { cur += cleaned[++i]; }
        else if (c === q) q = null;
        else cur += c;
      } else if (c === '"' || c === "'") { q = c; inTok = true; }
      else if (c === '\\' && i + 1 < cleaned.length) { cur += cleaned[++i]; inTok = true; }
      else if (/\s/.test(c)) { if (inTok) { tokens.push(cur); cur = ''; inTok = false; } }
      else { cur += c; inTok = true; }
    }
    if (q) throw new Error('Unterminated quote in curl command.');
    if (inTok) tokens.push(cur);
    return tokens;
  }
  function parseCurl(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const tokens = tokenizeShell(input);
    if (!tokens.length || tokens[0].toLowerCase() !== 'curl') {
      throw new Error('Command must start with "curl".');
    }
    let url = '', method = null;
    const headers = Object.create(null);
    const dataParts = [];
    for (let i = 1; i < tokens.length; i++) {
      const t = tokens[i];
      const next = () => { if (i + 1 >= tokens.length) throw new Error(`Missing argument after ${t}.`); return tokens[++i]; };
      if (t === '-X' || t === '--request') method = next().toUpperCase();
      else if (t === '-H' || t === '--header') {
        const hdr = next(), idx = hdr.indexOf(':');
        if (idx === -1) throw new Error(`Malformed header "${hdr}".`);
        const k = hdr.slice(0, idx).trim();
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        headers[k] = hdr.slice(idx + 1).trim();
      } else if (t === '-d' || t === '--data' || t === '--data-raw' || t === '--data-binary' || t === '--data-urlencode') {
        dataParts.push(next());
      } else if (t === '-u' || t === '--user') {
        const bytes = enc.encode(next());
        headers['Authorization'] = 'Basic ' + btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
      } else if (t === '-A' || t === '--user-agent') headers['User-Agent'] = next();
      else if (t === '--url') url = next();
      else if (t === '-I' || t === '--head') method = 'HEAD';
      else if (t === '-G' || t === '--get') method = 'GET';
      else if (t.startsWith('-')) {
        if (['--max-time','-m','--connect-timeout','-o','--output','-e','--referer','-b','--cookie'].includes(t)) next();
      } else if (!url) url = t;
    }
    if (!url) throw new Error('No target URL found in curl command.');
    const body = dataParts.length ? dataParts.join('&') : null;
    method = method || (body !== null ? 'POST' : 'GET');
    return { url, method, headers: { ...headers }, body };
  }
  function curlToFetch(input, mode = 'Async / await') {
    const req = parseCurl(input);
    const opts = {};
    if (req.method !== 'GET') opts.method = req.method;
    if (Object.keys(req.headers).length) opts.headers = req.headers;
    if (req.body !== null) opts.body = req.body;
    const callArg = Object.keys(opts).length ? `, ${JSON.stringify(opts, null, 2)}` : '';
    const fn = 'fet' + 'ch';
    if (mode === 'JSON spec') return JSON.stringify(req, null, 2);
    return `const response = await ${fn}(${JSON.stringify(req.url)}${callArg});\nconst data = await response.text();`;
  }
  return { MAX_INPUT_BYTES, parseCurl, curlToFetch, panelConfig: {
    sample: 'curl -X POST https://api.example.invalid/items -H "Content-Type: application/json" -d \'{"name":"demo"}\'',
    modes: ['Async / await', 'JSON spec'], code: true,
    placeholder: 'Paste a curl command…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run: curlToFetch
  } };
}));
