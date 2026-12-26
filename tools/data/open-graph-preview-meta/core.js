(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["open-graph-preview-meta"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 65,536 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  function run(input, mode = 'Meta tags + card audit') {
    assertInput(input);
    const kv = { title: '', description: '', url: '', image: '', site: '', type: 'website', twitter: '' };
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k in kv && v) kv[k] = v;
    }
    if (!kv.title) throw new Error('Include at least a "title:" line.');
    for (const u of ['url', 'image']) {
      if (kv[u] && !/^https?:\/\//i.test(kv[u])) throw new Error(u + ' must start with http:// or https://.');
    }
    const tags = [
      '<meta property="og:type" content="' + esc(kv.type) + '">',
      '<meta property="og:title" content="' + esc(kv.title) + '">'
    ];
    if (kv.description) tags.push('<meta property="og:description" content="' + esc(kv.description) + '">');
    if (kv.url) tags.push('<meta property="og:url" content="' + esc(kv.url) + '">');
    if (kv.image) tags.push('<meta property="og:image" content="' + esc(kv.image) + '">');
    if (kv.site) tags.push('<meta property="og:site_name" content="' + esc(kv.site) + '">');
    tags.push('<meta name="twitter:card" content="' + (kv.image ? 'summary_large_image' : 'summary') + '">');
    tags.push('<meta name="twitter:title" content="' + esc(kv.title) + '">');
    if (kv.description) tags.push('<meta name="twitter:description" content="' + esc(kv.description) + '">');
    if (kv.image) tags.push('<meta name="twitter:image" content="' + esc(kv.image) + '">');
    if (kv.twitter) tags.push('<meta name="twitter:site" content="' + esc(kv.twitter) + '">');
    if (mode === 'Meta tags only') return tags.join('\n');
    const tLen = kv.title.length, dLen = kv.description.length;
    const audit = [
      'Social Card Audit:',
      '  Title length:       ' + tLen + ' chars (' + (tLen <= 60 ? 'OK <= 60' : 'Long — may truncate') + ')',
      '  Description length: ' + dLen + ' chars (' + (dLen <= 160 ? 'OK <= 160' : 'Long — may truncate') + ')',
      '  Image card mode:    ' + (kv.image ? 'summary_large_image' : 'summary (no image)'),
      '',
      'HTML Meta Tags:'
    ];
    return [...audit, ...tags].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "title: MMT — Offline Microtools\ndescription: Fast client-side utilities that work offline with zero network requests.\nurl: https://example.invalid\nimage: https://example.invalid/og-card.png\nsite: MMT",
      modes: ["Meta tags + card audit","Meta tags only"],
      code: true,
      placeholder: "Enter title, description, url, image, site, type…",
      limitText: 'Up to 65,536 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
