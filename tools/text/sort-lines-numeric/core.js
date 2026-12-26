(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sort-lines-numeric"] = factory();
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

const numOf = s => { const m = /-?(?:\d+\.\d+|\d+)/.exec(s); return m ? Number(m[0]) : Infinity; };
  function run(input, mode = 'Ascending (smallest first)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const desc = mode.startsWith('Descending');
    return input.replace(/\r\n?/g, '\n').split('\n').sort((a, b) => {
      const na = numOf(a), nb = numOf(b);
      if (na !== nb) return desc ? nb - na : na - nb;
      return a.localeCompare(b);
    }).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "item 100\nitem 2\nitem 15\nitem -4\nitem 3.5",
      modes: ["Ascending (smallest first)","Descending (largest first)"],
      code: true,
      placeholder: "Paste lines containing numbers…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
