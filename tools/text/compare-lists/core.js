(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["compare-lists"] = factory();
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

function run(input, mode = 'Full report (case-insensitive)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = /\n---+\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const cs = mode.includes('case-sensitive');
    const key = s => cs ? s : s.toLowerCase();
    const toMap = txt => {
      const m = new Map();
      for (const l of txt.split('\n').map(s => s.trim()).filter(Boolean)) {
        const k = key(l);
        if (!m.has(k)) m.set(k, l);
      }
      return m;
    };
    const a = toMap(norm.slice(0, sep.index));
    const b = toMap(norm.slice(sep.index + sep[0].length));
    const both = [], onlyA = [], onlyB = [];
    for (const [k, v] of a) (b.has(k) ? both : onlyA).push(v);
    for (const [k, v] of b) if (!a.has(k)) onlyB.push(v);
    if (mode === 'JSON summary') return JSON.stringify({ both, onlyA, onlyB }, null, 2);
    return assertOutput([
      'In both (' + both.length + '):', ...(both.length ? both.map(x => '  ' + x) : ['  (none)']),
      '', 'Only in List A (' + onlyA.length + '):', ...(onlyA.length ? onlyA.map(x => '  ' + x) : ['  (none)']),
      '', 'Only in List B (' + onlyB.length + '):', ...(onlyB.length ? onlyB.map(x => '  ' + x) : ['  (none)'])
    ].join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "apple\nbanana\ncherry\n---\nbanana\ncherry\ndate",
      modes: ["Full report (case-insensitive)","Full report (case-sensitive)","JSON summary"],
      code: true,
      placeholder: "Paste List A, then \"---\", then List B…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
