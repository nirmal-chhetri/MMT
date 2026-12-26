(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-box-shadow"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 8192;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 8,192 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function px(v, name) {
    if (/^-?\d+(?:\.\d+)?(?:px|rem|em)?$/i.test(v)) return /[a-z]/i.test(v) ? v : (Number(v) === 0 ? '0' : v + 'px');
    throw new Error('Invalid ' + name + ' value "' + v + '".');
  }
  function run(input, mode = 'Custom layers (x y blur spread color)') {
    assertInput(input);
    if (mode === 'Subtle card preset') {
      return 'box-shadow: 0 1px 3px rgba(17, 24, 39, 0.08), 0 1px 2px rgba(17, 24, 39, 0.04);';
    }
    if (mode === 'Floating dialog preset') {
      return 'box-shadow: 0 12px 32px -4px rgba(17, 24, 39, 0.18), 0 4px 10px -2px rgba(17, 24, 39, 0.08);';
    }
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter at least one shadow layer: x y blur spread color');
    const layers = lines.map((line, i) => {
      const toks = line.split(/\s+/);
      if (toks.length < 5) throw new Error('Line ' + (i + 1) + ': provide "x y blur spread color [inset]".');
      const inset = toks[toks.length - 1].toLowerCase() === 'inset';
      const color = (inset ? toks.slice(4, -1) : toks.slice(4)).join(' ');
      if (!color) throw new Error('Line ' + (i + 1) + ': missing shadow color.');
      return (inset ? 'inset ' : '') + [px(toks[0], 'x'), px(toks[1], 'y'), px(toks[2], 'blur'), px(toks[3], 'spread'), color].join(' ');
    });
    return 'box-shadow:\n  ' + layers.join(',\n  ') + ';';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "0 2 6 -1 rgba(17,24,39,0.08)\n0 10 24 -4 rgba(17,24,39,0.14)",
      modes: ["Custom layers (x y blur spread color)","Subtle card preset","Floating dialog preset"],
      code: true,
      placeholder: "One shadow per line: x y blur spread color [inset] (px assumed for numbers)…",
      limitText: 'Up to 8,192 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
