(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["slug-url-check"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const RESERVED = new Set(['admin','api','auth','login','logout','static','assets','dist','index','null','undefined']);
  const enc = new TextEncoder();
  function normalizeSlug(s) {
    return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }
  function checkSlug(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const raw = input.trim();
    if (!raw) throw new Error('Enter a URL slug or title to check.');
    const issues = [];
    if (/[A-Z]/.test(raw)) issues.push('Contains uppercase letters (use lowercase for canonical URLs).');
    if (/\s/.test(raw)) issues.push('Contains whitespace.');
    if (/_/.test(raw)) issues.push('Uses underscores instead of SEO-standard hyphens.');
    if (/--/.test(raw)) issues.push('Contains consecutive hyphens ("--").');
    if (/^-|-$/.test(raw)) issues.push('Starts or ends with a hyphen.');
    if (/[^a-zA-Z0-9_-]/.test(raw)) issues.push('Contains non-ASCII or special characters.');
    if (raw.length > 75) issues.push(`Length (${raw.length}) exceeds recommended 75-character SEO ceiling.`);
    if (RESERVED.has(raw.toLowerCase())) issues.push(`"${raw}" collides with a commonly reserved route name.`);
    const suggested = normalizeSlug(raw);
    return { valid: issues.length === 0, input: raw, length: raw.length, issues, suggested };
  }
  function run(input, mode = 'Audit') {
    const r = checkSlug(input);
    if (mode === 'Suggested slug only') return r.suggested;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [`Status   : ${r.valid ? 'VALID SLUG' : 'NEEDS CLEANUP'}`, `Suggested: ${r.suggested}`, `Length   : ${r.length} chars`];
    if (r.issues.length) out.push('', 'Issues:', ...r.issues.map(x => '  - ' + x));
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, checkSlug, normalizeSlug, run, panelConfig: {
    sample: 'My_Awesome--Café Post 2026!', modes: ['Audit', 'Suggested slug only', 'JSON'], code: true,
    placeholder: 'Enter a URL slug or article title…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
