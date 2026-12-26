(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["keep-duplicate-lines"] = factory();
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

function run(input, mode = 'Unique repeated lines') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    const counts = new Map();
    for (const l of lines) counts.set(l, (counts.get(l) || 0) + 1);
    if (mode.startsWith('Only unique')) {
      const u = lines.filter(l => counts.get(l) === 1);
      return u.length ? u.join('\n') : 'No unique lines.';
    }
    if (mode.startsWith('All duplicate')) {
      const d = lines.filter(l => counts.get(l) > 1);
      return d.length ? d.join('\n') : 'No duplicate lines found.';
    }
    const res = [...counts.entries()].filter(([, c]) => c > 1).map(([l]) => l);
    return res.length ? res.join('\n') : 'No duplicate lines found.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "apple\nbanana\napple\ncherry\nbanana\ndate",
      modes: ["Unique repeated lines","All duplicate occurrences","Only unique (non-repeated) lines"],
      code: true,
      placeholder: "Paste a list to find repeated entries…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
