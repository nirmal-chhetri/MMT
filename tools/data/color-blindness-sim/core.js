(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["color-blindness-sim"] = factory();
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

const MATS = {
    Protanopia:   [0.567,0.433,0.000, 0.558,0.442,0.000, 0.000,0.242,0.758],
    Deuteranopia: [0.625,0.375,0.000, 0.700,0.300,0.000, 0.000,0.300,0.700],
    Tritanopia:   [0.950,0.050,0.000, 0.000,0.433,0.567, 0.000,0.475,0.525],
    Achromatopsia:[0.299,0.587,0.114, 0.299,0.587,0.114, 0.299,0.587,0.114]
  };
  const apply = ([r, g, b], m) => [r*m[0]+g*m[1]+b*m[2], r*m[3]+g*m[4]+b*m[5], r*m[6]+g*m[7]+b*m[8]];
  const lum = ([r, g, b]) => [r, g, b].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); }).reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
  function run(input, mode = 'All CVD simulations') {
    assertInput(input);
    const rgb = parseHexRgb(input);
    const baseHex = toHex(rgb);
    if (mode.includes('contrast')) {
      const L = lum(rgb);
      const cw = ((1.05) / (L + 0.05)).toFixed(2), cb = ((L + 0.05) / 0.05).toFixed(2);
      return 'Color: ' + baseHex + '\nContrast vs #ffffff: ' + cw + ':1\nContrast vs #000000: ' + cb + ':1';
    }
    const lines = ['Original:      ' + baseHex + '  rgb(' + rgb.join(', ') + ')', ''];
    for (const [name, m] of Object.entries(MATS)) {
      const out = apply(rgb, m).map(Math.round);
      lines.push((name + ':').padEnd(15) + toHex(out) + '  rgb(' + out.join(', ') + ')');
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "#e11d48",
      modes: ["All CVD simulations","Single color WCAG contrast vs white/black"],
      code: true,
      placeholder: "Enter a HEX (#rrggbb) or rgb(r,g,b) color…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
