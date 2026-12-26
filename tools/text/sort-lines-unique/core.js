(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sort-lines-unique"] = factory();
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

const cmp = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
  function run(input, mode = 'Sort A–Z + dedupe (case-insensitive)') {
    assertInput(input);
    const cs = mode.includes('case-sensitive');
    const desc = mode.startsWith('Sort Z');
    const seen = new Set(), out = [];
    for (const l of input.replace(/\r\n?/g, '\n').split('\n').map(s => s.trim()).filter(Boolean)) {
      const k = cs ? l : l.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(l); }
    }
    out.sort((a, b) => desc ? cmp(b, a) : cmp(a, b));
    return out.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "delta\nAlpha\nbeta\nalpha\n\ngamma\nbeta",
      modes: ["Sort A–Z + dedupe (case-insensitive)","Sort A–Z + dedupe (case-sensitive)","Sort Z–A + dedupe (case-insensitive)"],
      code: true,
      placeholder: "Paste lines to sort and deduplicate…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
