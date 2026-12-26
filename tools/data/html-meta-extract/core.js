(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["html-meta-extract"] = factory();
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

function run(input, mode = 'Readable summary') {
    assertInput(input);
    const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(input)?.[1]?.replace(/\s+/g, ' ').trim() || '';
    const metas = [];
    for (const m of input.matchAll(/<meta\b([^>]*)>/gi)) {
      const a = m[1];
      const key = /\b(?:name|property|http-equiv)\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(a);
      const val = /\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(a);
      if (key) metas.push({ key: key[1] ?? key[2], content: val ? (val[1] ?? val[2]) : '' });
    }
    const canon = /<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*\bhref\s*=\s*["']([^"']*)["']/i.exec(input)?.[1] || '';
    if (mode === 'JSON output') return JSON.stringify({ title, canonical: canon, meta: metas }, null, 2);
    const lines = [];
    if (title) lines.push('title: ' + title);
    if (canon) lines.push('canonical: ' + canon);
    for (const x of metas) lines.push(x.key + ': ' + x.content);
    return lines.length ? lines.join('\n') : 'No title or meta tags found.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<head><title>MMT</title><meta name=\"description\" content=\"Offline tools\"><meta property=\"og:type\" content=\"website\"><link rel=\"canonical\" href=\"https://example.invalid/\"></head>",
      modes: ["Readable summary","JSON output"],
      code: true,
      placeholder: "Paste HTML <head> or full HTML document…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
