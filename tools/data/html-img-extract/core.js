(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["html-img-extract"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Image src + alt audit') {
    assertInput(input);
    const imgs = [];
    for (const m of input.matchAll(/<img\b([^>]*)>/gi)) {
      const attrs = m[1];
      const src = /\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
      const alt = /\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
      imgs.push({ src: (src?.[1] ?? src?.[2] ?? '').trim(), hasAlt: Boolean(alt), alt: alt ? (alt[1] ?? alt[2] ?? '') : null });
    }
    if (!imgs.length) return 'No <img> tags found.';
    if (mode === 'JSON array') return JSON.stringify(imgs, null, 2);
    if (mode.includes('URLs only')) return [...new Set(imgs.map(i => i.src).filter(Boolean))].join('\n');
    return imgs.map((i, idx) => (idx + 1) + '. ' + (i.src || '(no src)') + '  |  alt: ' + (i.hasAlt ? JSON.stringify(i.alt) : 'MISSING')).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<img src=\"/logo.png\" alt=\"MMT Logo\"><img src=\"/banner.webp\">",
      modes: ["Image src + alt audit","Image src URLs only","JSON array"],
      code: true,
      placeholder: "Paste HTML markup containing <img> tags…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
