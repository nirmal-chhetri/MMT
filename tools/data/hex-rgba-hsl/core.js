(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hex-rgba-hsl"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function parseColor(raw) {
    const s = raw.trim();
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
    if (hex) {
      let h = hex[1];
      if (h.length <= 4) h = h.replace(/./g, c => c + c);
      return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), h.length === 8 ? parseInt(h.slice(6,8),16) / 255 : 1];
    }
    const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*(\d*(?:\.\d+)?%?))?\s*\)$/i.exec(s);
    if (rgb) {
      const r = Number(rgb[1]), g = Number(rgb[2]), b = Number(rgb[3]);
      const a = rgb[4] ? (rgb[4].endsWith('%') ? Number(rgb[4].slice(0,-1))/100 : Number(rgb[4])) : 1;
      if (r > 255 || g > 255 || b > 255 || a < 0 || a > 1) throw new Error('RGB channels must be 0–255 and alpha 0–1.');
      return [Math.round(r), Math.round(g), Math.round(b), a];
    }
    const hsl = /^hsla?\(\s*(-?\d+(?:\.\d+)?)(?:deg)?\s*[, ]\s*(\d+(?:\.\d+)?)%\s*[, ]\s*(\d+(?:\.\d+)?)%(?:\s*[,/]\s*(\d*(?:\.\d+)?%?))?\s*\)$/i.exec(s);
    if (hsl) {
      const h = ((Number(hsl[1]) % 360) + 360) % 360, sat = Number(hsl[2]) / 100, l = Number(hsl[3]) / 100;
      const a = hsl[4] ? (hsl[4].endsWith('%') ? Number(hsl[4].slice(0,-1))/100 : Number(hsl[4])) : 1;
      if (sat > 1 || l > 1 || a < 0 || a > 1) throw new Error('HSL saturation/lightness must be 0–100% and alpha 0–1.');
      const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
      const [r, g, b] = h < 60 ? [c,x,0] : h < 120 ? [x,c,0] : h < 180 ? [0,c,x] : h < 240 ? [0,x,c] : h < 300 ? [x,0,c] : [c,0,x];
      return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255), a];
    }
    throw new Error('Enter a valid HEX, RGB(A), or HSL(A) color.');
  }
  function hex2(n) { return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase(); }
  function run(input, mode = 'All formats') {
    assertInput(input);
    const [r, g, b, a] = parseColor(input);
    const aRound = Number(a.toFixed(3));
    if (mode === 'Blended on white & dark') {
      const blend = bg => '#' + [r, g, b].map((ch, i) => hex2(ch * a + bg[i] * (1 - a))).join('');
      return [
        'Original RGBA: rgba(' + r + ', ' + g + ', ' + b + ', ' + aRound + ')',
        'Over #FFFFFF:  ' + blend([255, 255, 255]),
        'Over #14161A:  ' + blend([20, 22, 26])
      ].join('\n');
    }
    const rn = r/255, gn = g/255, bn = b/255, hi = Math.max(rn,gn,bn), lo = Math.min(rn,gn,bn), d = hi - lo, l = (hi + lo)/2;
    let h = 0, s = 0;
    if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = Math.round(((hi === rn ? (gn - bn)/d + (gn < bn ? 6 : 0) : hi === gn ? (bn - rn)/d + 2 : (rn - gn)/d + 4) * 60)) % 360; }
    const hex6 = '#' + hex2(r) + hex2(g) + hex2(b);
    const hex8 = hex6 + hex2(a * 255);
    return [
      'HEX:       ' + hex6,
      'HEX8:      ' + hex8,
      'RGBA:      rgba(' + r + ', ' + g + ', ' + b + ', ' + aRound + ')',
      'CSS RGB:   rgb(' + r + ' ' + g + ' ' + b + ' / ' + Math.round(a * 100) + '%)',
      'HSLA:      hsla(' + h + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%, ' + aRound + ')'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "rgba(37, 87, 219, 0.75)",
      modes: ["All formats","Blended on white & dark"],
      code: true,
      placeholder: "Enter #RRGGBB, #RRGGBBAA, rgb(...), rgba(...), hsl(...), or hsla(…)…",
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
