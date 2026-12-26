(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["tsv-to-json"] = factory();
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

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function cast(v) {
    const t = v.trim();
    if (t === '') return '';
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (t === 'null') return null;
    if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(t)) return Number(t);
    return v;
  }
  function run(input, mode = 'JSON array of objects (auto types)') {
    assertInput(input);
    const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').filter(l => l.length > 0);
    if (!lines.length) return '[]';
    const rows = lines.map(l => l.split('\t'));
    if (mode === '2D JSON array') return assertOutput(JSON.stringify(rows, null, 2));
    const headers = rows[0].map((h, i) => h.trim() || ('col_' + (i + 1)));
    for (const h of headers) if (BLOCKED.has(h)) throw new Error('Unsafe column header "' + h + '" is not permitted.');
    const auto = mode.includes('auto types');
    const out = rows.slice(1).map(r => {
      const obj = Object.create(null);
      headers.forEach((h, i) => {
        const raw = r[i] ?? '';
        Object.defineProperty(obj, h, { value: auto ? cast(raw) : raw, enumerable: true, writable: true, configurable: true });
      });
      return obj;
    });
    return assertOutput(JSON.stringify(out, null, 2));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "id\tname\tscore\tactive\n1\tAda\t99.5\ttrue\n2\tLin\t88\tfalse",
      modes: ["JSON array of objects (auto types)","JSON objects (all strings)","2D JSON array"],
      code: true,
      placeholder: "Paste tab-separated (TSV) spreadsheet rows…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
