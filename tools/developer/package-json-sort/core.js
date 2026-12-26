(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["package-json-sort"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const ORDER = ['name','version','private','description','keywords','homepage','bugs','license','author','contributors','funding','type','main','module','types','exports','bin','files','engines','packageManager','workspaces','scripts','dependencies','devDependencies','peerDependencies','optionalDependencies','overrides'];
  const SORT_SUB = new Set(['scripts','dependencies','devDependencies','peerDependencies','optionalDependencies','overrides']);
  const enc = new TextEncoder();
  function sortObjectAlpha(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
    const out = {};
    for (const k of Object.keys(obj).sort()) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = obj[k];
    }
    return out;
  }
  function sortPackageJson(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    let parsed;
    try { parsed = JSON.parse(input); } catch { throw new Error('Input is not valid JSON.'); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('package.json must be a JSON object.');
    const keys = Object.keys(parsed).filter(k => k !== '__proto__' && k !== 'constructor' && k !== 'prototype');
    const known = ORDER.filter(k => Object.prototype.hasOwnProperty.call(parsed, k));
    const extra = keys.filter(k => !ORDER.includes(k)).sort();
    const out = {};
    for (const k of [...known, ...extra]) {
      out[k] = SORT_SUB.has(k) ? sortObjectAlpha(parsed[k]) : parsed[k];
    }
    return JSON.stringify(out, null, 2) + '\n';
  }
  return { MAX_INPUT_BYTES, sortPackageJson, panelConfig: {
    sample: '{"dependencies":{"zod":"^3.23.0","acorn":"^8.12.0"},"scripts":{"test":"node --test","build":"node build.mjs"},"version":"1.0.0","name":"demo-pkg","type":"module"}',
    modes: ['Canonical sort'], code: true,
    placeholder: 'Paste package.json content…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: sortPackageJson
  } };
}));
