(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["html-link-extract"] = factory();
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

function run(input, mode = 'Unique href URLs') {
    assertInput(input);
    const links = [];
    for (const m of input.matchAll(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a>/gi)) {
      const href = (m[1] ?? m[2] ?? m[3] ?? '').trim();
      const text = m[4].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (href) links.push({ text, href });
    }
    if (!links.length) return 'No <a href> links found.';
    if (mode === 'JSON array') return JSON.stringify(links, null, 2);
    if (mode === 'Text -> URL list') return links.map(l => (l.text || '(empty)') + ' -> ' + l.href).join('\n');
    return [...new Set(links.map(l => l.href))].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<nav><a href=\"https://example.invalid/docs\">Docs</a> <a href=\"/about\">About</a></nav>",
      modes: ["Unique href URLs","Text -> URL list","JSON array"],
      code: true,
      placeholder: "Paste raw HTML markup…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
