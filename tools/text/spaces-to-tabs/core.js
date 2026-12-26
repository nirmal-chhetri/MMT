(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["spaces-to-tabs"] = factory();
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

function run(input, mode = '2 spaces -> 1 tab (leading)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    if (mode.startsWith('All 4-space')) return input.replace(/    /g, '\t');
    const w = mode.startsWith('4') ? 4 : 2;
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => {
      const m = /^( +)/.exec(l);
      if (!m) return l;
      const tabs = Math.floor(m[1].length / w), rem = m[1].length % w;
      return '\t'.repeat(tabs) + ' '.repeat(rem) + l.slice(m[1].length);
    }).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "function ok() {\n  if (true) {\n    return 1;\n  }\n}",
      modes: ["2 spaces -> 1 tab (leading)","4 spaces -> 1 tab (leading)","All 4-space runs -> tabs"],
      code: true,
      placeholder: "Paste space-indented text or code…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
