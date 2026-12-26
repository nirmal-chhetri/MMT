(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["xml-attribute-extract"] = factory();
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

function run(input, mode = 'Extract named attribute (line 1 + ---)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    const target = sep !== -1 ? norm.slice(0, sep).trim() : '';
    const xml = sep !== -1 ? norm.slice(sep + 5) : norm;
    const all = [];
    for (const tm of xml.matchAll(/<([A-Za-z_][\w:.-]*)\s+([^>]+?)\/?>/g)) {
      const tag = tm[1];
      for (const am of tm[2].matchAll(/([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
        const name = am[1], val = am[2] ?? am[3] ?? '';
        if (mode.includes('all attributes') || !target || name === target) all.push({ tag, name, value: val });
      }
    }
    if (!all.length) return 'No matching attributes found.';
    if (mode.includes('JSON')) return JSON.stringify(all, null, 2);
    return all.map(x => x.value).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "id\n---\n<catalog><tool id=\"1\" tier=\"3\"/><tool id=\"2\" tier=\"3\"/></catalog>",
      modes: ["Extract named attribute (line 1 + ---)","Extract all attributes (JSON)"],
      code: true,
      placeholder: "Line 1: attribute name, Line 2: ---, Lines below: XML…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
