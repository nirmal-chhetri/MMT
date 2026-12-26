(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["jsonld-article-gen"] = factory();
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

const safeScriptJson = obj => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');
  function run(input, mode = 'Article (<script> tag)') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const idx = l.indexOf(':');
      if (idx === -1) continue;
      const k = l.slice(0, idx).trim().toLowerCase(), v = l.slice(idx + 1).trim();
      if (k && v && !['__proto__','constructor','prototype'].includes(k)) kv[k] = v;
    }
    if (!kv.headline) throw new Error('Include a "headline:" line.');
    for (const u of ['url', 'image']) {
      if (kv[u] && !/^https?:\/\//i.test(kv[u])) throw new Error(u + ' must start with http:// or https://.');
    }
    const doc = {
      '@context': 'https://schema.org',
      '@type': mode.startsWith('BlogPosting') ? 'BlogPosting' : 'Article',
      headline: kv.headline
    };
    if (kv.description) doc.description = kv.description;
    if (kv.author) doc.author = { '@type': 'Person', name: kv.author };
    if (kv.publisher) doc.publisher = { '@type': 'Organization', name: kv.publisher };
    if (kv.published) doc.datePublished = kv.published;
    if (kv.modified) doc.dateModified = kv.modified;
    if (kv.url) doc.mainEntityOfPage = { '@type': 'WebPage', '@id': kv.url };
    if (kv.image) doc.image = [kv.image];
    const json = safeScriptJson(doc);
    if (mode === 'Raw JSON-LD only') return json;
    return '<script type="application/ld+json">\n' + json + '\n</script>';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "headline: Building Offline-First Microtools\nauthor: Ada Lovelace\npublisher: MMT Docs\npublished: 2026-12-24\nurl: https://example.invalid/article\nimage: https://example.invalid/cover.png\ndescription: How to ship fast client-side utilities under 40 KiB JS.",
      modes: ["Article (<script> tag)","BlogPosting (<script> tag)","Raw JSON-LD only"],
      code: true,
      placeholder: "Enter headline, author, publisher, published, url, image, description…",
      limitText: 'Up to 65,536 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
