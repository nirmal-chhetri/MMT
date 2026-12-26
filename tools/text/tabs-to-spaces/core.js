(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["tabs-to-spaces"] = factory();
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

function expandStops(line, w) {
    let out = '', col = 0;
    for (const ch of line) {
      if (ch === '\t') { const n = w - (col % w); out += ' '.repeat(n); col += n; }
      else { out += ch; col++; }
    }
    return out;
  }
  function run(input, mode = '2 spaces per tab') {
    assertInput(input);
    const w = mode.startsWith('8') ? 8 : mode.startsWith('4') ? 4 : 2;
    if (mode.includes('tab stops')) {
      return assertOutput(input.replace(/\r\n?/g, '\n').split('\n').map(l => expandStops(l, w)).join('\n'));
    }
    return assertOutput(input.replace(/\t/g, ' '.repeat(w)));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "function ok() {\n\tif (true) {\n\t\treturn 1;\n\t}\n}",
      modes: ["2 spaces per tab","4 spaces per tab","8 spaces (column tab stops)"],
      code: true,
      placeholder: "Paste tab-indented text or code…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
