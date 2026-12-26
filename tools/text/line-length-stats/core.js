(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["line-length-stats"] = factory();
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

function run(input, mode = 'Summary stats') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const lens = lines.map(l => Array.from(l).length);
    if (mode === 'Annotated lengths') {
      return assertOutput(lines.map((l, i) => 'L' + String(i + 1).padStart(3) + ' [' + String(lens[i]).padStart(3) + ']: ' + l).join('\n'));
    }
    if (mode === 'Lines exceeding 80 chars') {
      const over = lines.map((l, i) => [i + 1, lens[i], l]).filter(([, n]) => n > 80);
      return over.length ? over.map(([ln, n, l]) => 'L' + ln + ' (' + n + ' chars): ' + l).join('\n') : 'All lines are <= 80 characters.';
    }
    const sorted = lens.slice().sort((a, b) => a - b);
    const sum = lens.reduce((a, b) => a + b, 0);
    const med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    const over80 = lens.filter(n => n > 80).length;
    return [
      'Total lines:   ' + lines.length,
      'Min / Max:     ' + sorted[0] + ' / ' + sorted[sorted.length - 1] + ' chars',
      'Average:       ' + normZero((sum / lines.length).toFixed(1)) + ' chars',
      'Median:        ' + normZero(med) + ' chars',
      'Over 80 chars: ' + over80
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "short\nmedium length line here\nthis line is intentionally quite a bit longer than the previous two lines in the file",
      modes: ["Summary stats","Lines exceeding 80 chars","Annotated lengths"],
      code: true,
      placeholder: "Paste text or source code to inspect line lengths…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
