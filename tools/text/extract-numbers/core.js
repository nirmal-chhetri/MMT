(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-numbers"] = factory();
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

function run(input, mode = 'All numbers') {
    assertInput(input);
    const re = mode === 'Integers only'
      ? /(?<![\d.])-?\d+(?!\.\d)/g
      : /-?(?:\d+\.\d+|\d+)/g;
    const raw = input.match(re) || [];
    if (!raw.length) return 'No numbers found.';
    if (mode === 'Unique numbers') return [...new Set(raw)].join('\n');
    if (mode === 'Sum & stats') {
      const nums = raw.map(Number).filter(Number.isFinite);
      const sum = nums.reduce((a, b) => a + b, 0);
      const clean = n => { const v = Number(n.toPrecision(12)); return Object.is(v, -0) ? 0 : v; };
      return [
        'Count:   ' + nums.length,
        'Sum:     ' + clean(sum),
        'Average: ' + clean(sum / nums.length),
        'Min:     ' + clean(Math.min(...nums)),
        'Max:     ' + clean(Math.max(...nums))
      ].join('\n');
    }
    return raw.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Invoice #402: 3 items at $19.50 each, discount -5.25, tax 4.10.",
      modes: ["All numbers","Integers only","Sum & stats","Unique numbers"],
      code: true,
      placeholder: "Paste text containing numbers…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
