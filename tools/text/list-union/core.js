(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["list-union"] = factory();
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

function run(input, mode = 'Unique (preserve order)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const lines = norm.split('\n').map(s => s.trim()).filter(l => l && !/^---+$/.test(l));
    const cs = mode.startsWith('Case-sensitive');
    const seen = new Set(), out = [];
    for (const l of lines) {
      const k = cs ? l : l.toLowerCase();
      if (!seen.has(k)) { seen.add(k); out.push(l); }
    }
    if (mode === 'Unique sorted A–Z') out.sort((a, b) => a.localeCompare(b));
    return out.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "alpha\nbeta\n---\nbeta\ngamma\ndelta",
      modes: ["Unique (preserve order)","Unique sorted A–Z","Case-sensitive unique"],
      code: true,
      placeholder: "Paste List A, then \"---\", then List B (or one combined list)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
