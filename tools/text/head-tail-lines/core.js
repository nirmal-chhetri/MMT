(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["head-tail-lines"] = factory();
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

function run(input, mode = 'First N lines (head)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = norm.indexOf('\n---\n');
    let n = 10, body = norm;
    if (sep !== -1 && mode.includes('N lines')) {
      n = Number(norm.slice(0, sep).trim());
      body = norm.slice(sep + 5);
    }
    if (!Number.isInteger(n) || n < 1) throw new Error('N must be a positive whole number.');
    const lines = body.split('\n');
    return (mode.startsWith('Last') ? lines.slice(-n) : lines.slice(0, n)).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "2\n---\nLine 1\nLine 2\nLine 3\nLine 4\nLine 5",
      modes: ["First N lines (head)","Last N lines (tail)","First 10 lines","Last 10 lines"],
      code: true,
      placeholder: "Line 1: N, Line 2: ---, Lines below: text…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
