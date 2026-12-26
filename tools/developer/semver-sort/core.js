(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["semver-sort"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const enc = new TextEncoder();
  const RE = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
  function parseSemver(raw) {
    const m = RE.exec(raw);
    if (!m) throw new Error(`Invalid SemVer 2.0.0 version "${raw}".`);
    return { raw, major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ? m[4].split('.') : [] };
  }
  function cmpSemver(a, b) {
    if (a.major !== b.major) return a.major - b.major;
    if (a.minor !== b.minor) return a.minor - b.minor;
    if (a.patch !== b.patch) return a.patch - b.patch;
    if (!a.pre.length && !b.pre.length) return 0;
    if (!a.pre.length) return 1;
    if (!b.pre.length) return -1;
    const n = Math.max(a.pre.length, b.pre.length);
    for (let i = 0; i < n; i++) {
      if (i >= a.pre.length) return -1;
      if (i >= b.pre.length) return 1;
      const ai = a.pre[i], bi = b.pre[i];
      if (ai === bi) continue;
      const an = /^\d+$/.test(ai), bn = /^\d+$/.test(bi);
      if (an && bn) return Number(ai) - Number(bi);
      if (an) return -1;
      if (bn) return 1;
      return ai < bi ? -1 : 1;
    }
    return 0;
  }
  function sortSemvers(input, mode = 'Ascending') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 65,536 byte limit.');
    const lines = input.split(/[\r\n,]+/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter one or more SemVer versions (one per line).');
    let parsed = lines.map(parseSemver);
    if (mode === 'Stable only (desc)') parsed = parsed.filter(v => v.pre.length === 0);
    parsed.sort((a, b) => (mode === 'Ascending' ? 1 : -1) * cmpSemver(a, b));
    return parsed.map(v => v.raw).join('\n');
  }
  return { MAX_INPUT_BYTES, parseSemver, cmpSemver, sortSemvers, panelConfig: {
    sample: '1.0.0\n1.0.0-alpha\n1.0.0-alpha.1\n1.0.0-beta.2\n1.0.0-beta.11\n1.0.0-rc.1\n2.1.0\n1.10.0',
    modes: ['Ascending', 'Descending', 'Stable only (desc)'], code: true,
    placeholder: 'Paste SemVer versions (one per line or comma-separated)…', limitText: 'Up to 65,536 bytes', maxInputBytes: MAX_INPUT_BYTES, run: sortSemvers
  } };
}));
