(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csp-builder"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 32768;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 32,768 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const DIR_RE = /^[a-z][a-z0-9-]*$/;
  const RISKY = [
    ["'unsafe-inline'", 'Allows inline scripts/styles (XSS risk).'],
    ["'unsafe-eval'", 'Allows dynamic code evaluation.'],
    ['*', 'Wildcard allows loading resources from any origin.'],
    ['http:', 'Allows insecure unencrypted HTTP origins.'],
    ['data:', 'Allows data: URIs (dangerous in script-src/object-src).']
  ];
  function run(input, mode = 'Build single-line CSP') {
    assertInput(input);
    if (mode === 'Strict offline preset') {
      return "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' blob:; worker-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
    }
    const raw = input.trim();
    if (!raw) throw new Error('Enter CSP directives to build or audit.');
    if (mode === 'Audit existing CSP') {
      const cleaned = raw.replace(/^content-security-policy\s*:/i, '').trim();
      const parts = cleaned.split(';').map(s => s.trim()).filter(Boolean);
      const dirs = new Map();
      const warnings = [];
      for (const p of parts) {
        const toks = p.split(/\s+/);
        const name = toks[0].toLowerCase();
        const vals = toks.slice(1);
        if (dirs.has(name)) warnings.push('Duplicate directive "' + name + '" (browsers ignore duplicates).');
        dirs.set(name, vals);
        for (const [tok, why] of RISKY) {
          if (vals.includes(tok)) warnings.push(name + ' contains ' + tok + ' — ' + why);
        }
      }
      if (!dirs.has('default-src')) warnings.push('Missing default-src fallback directive.');
      if (!dirs.has('frame-ancestors')) warnings.push('Missing frame-ancestors (clickjacking protection).');
      if (!dirs.has('base-uri')) warnings.push('Missing base-uri (base-tag injection protection).');
      const lines = ['Directives parsed: ' + dirs.size, 'Status: ' + (warnings.length ? warnings.length + ' finding(s)' : 'Strong strict baseline')];
      if (warnings.length) lines.push('', ...warnings.map((w, i) => (i + 1) + '. ' + w));
      return lines.join('\n');
    }
    const out = [];
    for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#')) continue;
      const sep = t.indexOf(':') !== -1 ? t.indexOf(':') : t.search(/\s/);
      if (sep === -1) throw new Error('Provide directive and value on line: ' + t);
      const dir = t.slice(0, sep).trim().toLowerCase();
      const val = t.slice(sep + 1).trim().replace(/;+$/, '');
      if (!DIR_RE.test(dir) || !val) throw new Error('Invalid CSP directive "' + dir + '".');
      out.push(dir + ' ' + val.replace(/\s+/g, ' '));
    }
    if (!out.length) throw new Error('Add at least one CSP directive.');
    return out.join('; ');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "default-src: 'none'\nscript-src: 'self'\nstyle-src: 'self'\nimg-src: 'self' blob:\nconnect-src: 'none'\nframe-ancestors: 'none'",
      modes: ["Build single-line CSP","Audit existing CSP","Strict offline preset"],
      code: true,
      placeholder: "Build: directive: values (one per line) · Audit: paste full CSP header…",
      limitText: 'Up to 32,768 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
