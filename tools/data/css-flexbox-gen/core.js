(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-flexbox-gen"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

const SAFE = /^[a-z0-9.% -]+$/i;
  const pick = (v, fb) => v && SAFE.test(v) ? v.trim() : fb;
  function run(input, mode = 'Custom flex container') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const i = l.indexOf(':');
      if (i !== -1) kv[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
    }
    const gap = pick(kv.gap, '1rem');
    if (mode === 'Center both axes') return '.center {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: ' + gap + ';\n}';
    if (mode.startsWith('Navbar')) return '.navbar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: ' + gap + ';\n}';
    if (mode === 'Vertical stack') return '.stack {\n  display: flex;\n  flex-direction: column;\n  gap: ' + gap + ';\n}';
    return [
      '.flex {',
      '  display: flex;',
      '  flex-direction: ' + pick(kv.direction, 'row') + ';',
      '  flex-wrap: ' + pick(kv.wrap, 'wrap') + ';',
      '  justify-content: ' + pick(kv.justify, 'flex-start') + ';',
      '  align-items: ' + pick(kv.align, 'center') + ';',
      '  gap: ' + gap + ';',
      '}'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "direction: row\njustify: space-between\nalign: center\ngap: 1rem\nwrap: wrap",
      modes: ["Custom flex container","Center both axes","Navbar (space-between)","Vertical stack"],
      code: true,
      placeholder: "Enter direction, justify, align, gap, wrap…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
