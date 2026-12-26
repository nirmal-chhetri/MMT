(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sri-tag-builder"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const enc = new TextEncoder();
  const escAttr = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  function buildSriTag(input, mode = 'Script tag') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const parts = input.trim().split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Provide "assetURL, sha384-..." (e.g., https://cdn.example.invalid/app.js, sha384-...).');
    const [url, integrity] = parts;
    if (!/^(?:https:\/\/|\/|\.\.?\/)/.test(url) || /[\s"'<>]/.test(url)) {
      throw new Error('Asset URL must be an https:// URL or relative path without quotes/spaces.');
    }
    if (!/^sha(?:256|384|512)-[A-Za-z0-9+/]+=*(?:\s+sha(?:256|384|512)-[A-Za-z0-9+/]+=*)*$/.test(integrity)) {
      throw new Error('Integrity must use W3C SRI format: sha256-..., sha384-..., or sha512-....');
    }
    const u = escAttr(url), i = escAttr(integrity);
    if (mode === 'Stylesheet link') {
      return `<link rel="stylesheet" href="${u}" integrity="${i}" crossorigin="anonymous" referrerpolicy="no-referrer">`;
    }
    return `<script src="${u}" integrity="${i}" crossorigin="anonymous" referrerpolicy="no-referrer" defer></script>`;
  }
  return { MAX_INPUT_BYTES, buildSriTag, panelConfig: {
    sample: 'https://cdn.example.invalid/lib.js\nsha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQlGYl1kPzQho1wx4JwY8wC',
    modes: ['Script tag', 'Stylesheet link'], code: true,
    placeholder: 'Line 1: https://... or /path.js\nLine 2: sha384-…', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSriTag
  } };
}));
