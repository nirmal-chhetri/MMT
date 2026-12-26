(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-clip-path-gen"] = factory();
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

const PRESETS = {
    triangle: 'polygon(50% 0%, 0% 100%, 100% 100%)',
    diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
    pentagon: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
    hexagon: 'polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)',
    octagon: 'polygon(30% 0%, 70% 0%, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0% 70%, 0% 30%)',
    bevel: 'polygon(12% 0%, 88% 0%, 100% 12%, 100% 88%, 88% 100%, 12% 100%, 0% 88%, 0% 12%)',
    chevron: 'polygon(0% 0%, 75% 0%, 100% 50%, 75% 100%, 0% 100%, 25% 50%)',
    star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
  };
  function ngon(n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n - Math.PI / 2;
      pts.push((50 + 50 * Math.cos(a)).toFixed(1) + '% ' + (50 + 50 * Math.sin(a)).toFixed(1) + '%');
    }
    return 'polygon(' + pts.join(', ') + ')';
  }
  function run(input, mode = 'Preset shape (hexagon/diamond/star/arrow/bevel)') {
    assertInput(input);
    const q = input.trim().toLowerCase();
    if (mode.startsWith('Regular') || /^\d+$/.test(q)) {
      const n = Number(q.match(/\d+/)?.[0] || 6);
      if (!Number.isInteger(n) || n < 3 || n > 24) throw new Error('Enter between 3 and 24 polygon sides.');
      return '.shape {\n  clip-path: ' + ngon(n) + ';\n}';
    }
    const p = PRESETS[q] || PRESETS.hexagon;
    return '.shape {\n  clip-path: ' + p + ';\n}\n\n/* Available presets: ' + Object.keys(PRESETS).join(', ') + ' */';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "hexagon",
      modes: ["Preset shape (hexagon/diamond/star/arrow/bevel)","Regular N-gon polygon (enter sides 3–24)"],
      code: true,
      placeholder: "Enter shape name (hexagon, octagon, diamond, star, chevron) or side count (3–24)…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
