(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["semver-bump-batch"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const enc = new TextEncoder();
  const RE = /^(v)?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
  function bumpSemver(input, mode = 'Patch') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 32,768 byte limit.');
    const lines = input.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter one or more SemVer versions (e.g., 1.4.2).');
    return lines.map(ln => {
      const m = RE.exec(ln);
      if (!m) throw new Error(`Invalid SemVer "${ln}".`);
      let pfx = m[1] || '', maj = +m[2], min = +m[3], pat = +m[4], pre = '';
      if (mode === 'Major') { maj++; min = 0; pat = 0; }
      else if (mode === 'Minor') { min++; pat = 0; }
      else if (mode === 'Pre-minor (rc.0)') { min++; pat = 0; pre = '-rc.0'; }
      else { pat++; }
      return `${pfx}${maj}.${min}.${pat}${pre}`;
    }).join('\n');
  }
  return { MAX_INPUT_BYTES, bumpSemver, panelConfig: { sample: 'v1.4.2\n0.9.8\n2.0.0-beta.1', modes: ['Patch', 'Minor', 'Major', 'Pre-minor (rc.0)'], code: true, placeholder: 'One SemVer version per line…', limitText: 'Up to 32,768 bytes', maxInputBytes: MAX_INPUT_BYTES, run: bumpSemver } };
}));
