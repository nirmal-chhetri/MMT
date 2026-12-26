(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["markdown-link-extract"] = factory();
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

function run(input, mode = 'All links (URLs only)') {
    assertInput(input);
    const clean = input.replace(/\r\n?/g, '\n').replace(/^```[^\n]*\n[\s\S]*?^```[ \t]*$/gm, '');
    const items = [];
    for (const m of clean.matchAll(/(!?)\[([^\]]*)\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
      items.push({ kind: m[1] ? 'image' : 'link', label: m[2].trim(), url: m[3].trim() });
    }
    for (const m of clean.matchAll(/^\[([^\]]+)\]:\s*(\S+)/gm)) {
      items.push({ kind: 'ref', label: m[1].trim(), url: m[2].trim() });
    }
    for (const m of clean.matchAll(/<(https?:\/\/[^>\s]+)>/g)) {
      items.push({ kind: 'autolink', label: m[1], url: m[1] });
    }
    const filtered = mode === 'Images only' ? items.filter(x => x.kind === 'image') : items;
    if (!filtered.length) return 'No Markdown links found.';
    if (mode === 'JSON list') return JSON.stringify(filtered, null, 2);
    if (mode === 'Label -> URL list') return filtered.map(x => '[' + x.kind + '] ' + (x.label || '(no label)') + ' -> ' + x.url).join('\n');
    return [...new Set(filtered.map(x => x.url))].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "See [Docs](https://example.invalid/docs), ![Logo](https://example.invalid/logo.png), and <https://example.invalid/api>.\n\n[ref]: https://example.invalid/ref",
      modes: ["All links (URLs only)","Label -> URL list","Images only","JSON list"],
      code: true,
      placeholder: "Paste Markdown text to extract links…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
