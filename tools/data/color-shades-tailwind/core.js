(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["color-shades-tailwind"] = factory();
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

  function parseHexRgb(raw) {
    const s = raw.trim();
    const hm = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (hm) {
      let h = hm[1];
      if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
      return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
    }
    const rm = /^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})/i.exec(s);
    if (rm) {
      const rgb = [Number(rm[1]), Number(rm[2]), Number(rm[3])];
      if (rgb.every(n => n >= 0 && n <= 255)) return rgb;
    }
    throw new Error('Enter a valid HEX (#rrggbb) or rgb(r,g,b) color.');
  }
  const toHex = ([r, g, b]) => '#' + [r, g, b].map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');

const STEPS = [
    [50, 0.92, 255], [100, 0.84, 255], [200, 0.68, 255], [300, 0.48, 255], [400, 0.24, 255],
    [500, 0, 0],
    [600, 0.16, 0], [700, 0.34, 0], [800, 0.52, 0], [900, 0.68, 0], [950, 0.80, 0]
  ];
  function run(input, mode = 'CSS custom properties (:root)') {
    assertInput(input);
    const base = parseHexRgb(input);
    const entries = STEPS.map(([k, amt, target]) => [k, toHex(base.map(c => c + (target - c) * amt))]);
    if (mode.startsWith('Tailwind')) {
      return 'brand: {\n' + entries.map(([k, h]) => '  ' + k + ": '" + h + "',").join('\n') + '\n}';
    }
    return ':root {\n' + entries.map(([k, h]) => '  --color-brand-' + k + ': ' + h + ';').join('\n') + '\n}';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "#2563eb",
      modes: ["CSS custom properties (:root)","Tailwind config object"],
      code: true,
      placeholder: "Enter a base brand HEX color (#2563eb)…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
