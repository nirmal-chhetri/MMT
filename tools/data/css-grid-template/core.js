(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-grid-template"] = factory();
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

const cleanLen = (v, fallback) => /^\d+(?:\.\d+)?(?:px|rem|em|%|fr|ch)$/.test(String(v || '').trim()) ? v.trim() : fallback;
  function run(input, mode = 'Responsive auto-fit grid') {
    assertInput(input);
    const kv = Object.create(null);
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const idx = l.indexOf(':');
      if (idx !== -1) kv[l.slice(0, idx).trim().toLowerCase()] = l.slice(idx + 1).trim();
    }
    const cols = Math.min(24, Math.max(1, parseInt(kv.cols || kv.columns || '3', 10) || 3));
    const gap = cleanLen(kv.gap, '1rem');
    const minW = cleanLen(kv.min || kv.minmax, '240px');
    if (mode === 'Holy-grail named areas') {
      return [
        '.layout {',
        '  display: grid;',
        '  min-height: 100dvh;',
        '  gap: ' + gap + ';',
        '  grid-template-columns: minmax(12rem, 16rem) minmax(0, 1fr);',
        '  grid-template-rows: auto 1fr auto;',
        '  grid-template-areas:',
        '    "header header"',
        '    "nav    main"',
        '    "footer footer";',
        '}',
        '.layout > header { grid-area: header; }',
        '.layout > nav    { grid-area: nav; }',
        '.layout > main   { grid-area: main; }',
        '.layout > footer { grid-area: footer; }'
      ].join('\n');
    }
    if (mode === 'Fixed column grid') {
      return [
        '.grid {',
        '  display: grid;',
        '  grid-template-columns: repeat(' + cols + ', minmax(0, 1fr));',
        '  gap: ' + gap + ';',
        '}',
        '@media (max-width: 640px) {',
        '  .grid { grid-template-columns: minmax(0, 1fr); }',
        '}'
      ].join('\n');
    }
    return [
      '.grid {',
      '  display: grid;',
      '  grid-template-columns: repeat(auto-fit, minmax(min(100%, ' + minW + '), 1fr));',
      '  gap: ' + gap + ';',
      '}'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "cols: 3\nmin: 240px\ngap: 16px",
      modes: ["Responsive auto-fit grid","Fixed column grid","Holy-grail named areas"],
      code: true,
      placeholder: "Enter cols, min (e.g. 240px), gap (e.g. 16px), rows…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
