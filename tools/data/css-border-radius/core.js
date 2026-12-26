(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-border-radius"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 16,384 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function simplify(vals, unit) {
    const f = n => (n === 0 ? '0' : n + unit);
    const [a, b, c, d] = vals;
    if (a === b && b === c && c === d) return f(a);
    if (a === c && b === d) return f(a) + ' ' + f(b);
    if (b === d) return f(a) + ' ' + f(b) + ' ' + f(c);
    return f(a) + ' ' + f(b) + ' ' + f(c) + ' ' + f(d);
  }
  function parseQuad(str) {
    const nums = (str.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    if (!nums.length || nums.some(n => !Number.isFinite(n) || n < 0)) throw new Error('Enter non-negative radius numbers.');
    if (nums.length === 1) return [nums[0], nums[0], nums[0], nums[0]];
    if (nums.length === 2) return [nums[0], nums[1], nums[0], nums[1]];
    if (nums.length === 3) return [nums[0], nums[1], nums[2], nums[1]];
    return nums.slice(0, 4);
  }
  function run(input, mode = 'Standard 4-corner shorthand') {
    assertInput(input);
    const trimmed = input.trim();
    if (mode === 'Design-system scale tokens') {
      const base = Math.max(2, Number((trimmed.match(/\d+(?:\.\d+)?/) || ['8'])[0]));
      return [
        ':root {',
        '  --radius-sm: ' + Math.round(base * 0.5) + 'px;',
        '  --radius-md: ' + base + 'px;',
        '  --radius-lg: ' + Math.round(base * 1.5) + 'px;',
        '  --radius-xl: ' + Math.round(base * 2.5) + 'px;',
        '  --radius-pill: 9999px;',
        '}'
      ].join('\n');
    }
    const unit = /rem\b/i.test(trimmed) ? 'rem' : /%/.test(trimmed) ? '%' : 'px';
    if (mode.startsWith('Elliptical') || trimmed.includes('/')) {
      const [left, right = left] = trimmed.split('/');
      const h = simplify(parseQuad(left), unit);
      const v = simplify(parseQuad(right), unit);
      return '.shape {\n  border-radius: ' + h + ' / ' + v + ';\n}';
    }
    const q = parseQuad(trimmed);
    const short = simplify(q, unit);
    const f = n => n === 0 ? '0' : n + unit;
    return [
      '.box {',
      '  border-radius: ' + short + ';',
      '}',
      '',
      '/* Individual corners */',
      'border-top-left-radius: ' + f(q[0]) + ';',
      'border-top-right-radius: ' + f(q[1]) + ';',
      'border-bottom-right-radius: ' + f(q[2]) + ';',
      'border-bottom-left-radius: ' + f(q[3]) + ';'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "12 12 4 4 px",
      modes: ["Standard 4-corner shorthand","Elliptical (horizontal / vertical)","Design-system scale tokens"],
      code: true,
      placeholder: "Enter 1–4 radii + optional unit (e.g. \"12 12 4 4 px\" or \"30 70 70 30 / 30 30 70 70 %\")…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
