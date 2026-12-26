(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rgb-to-hex"] = factory();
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

function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0, s = 0; const l = (max + min) / 2;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }
  function run(input, mode = 'HEX + HSL breakdown') {
    assertInput(input);
    const nums = (input.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    if (nums.length < 3) throw new Error('Enter R, G, B numbers (0–255).');
    const [r, g, b] = nums.slice(0, 3).map(Math.round);
    if ([r, g, b].some(v => v < 0 || v > 255)) throw new Error('RGB channels must be between 0 and 255.');
    const hex = toHex([r, g, b]);
    if (mode === 'HEX only') return hex;
    const [h, s, l] = rgbToHsl(r, g, b);
    return 'HEX: ' + hex + '\nRGB: rgb(' + r + ', ' + g + ', ' + b + ')\nHSL: hsl(' + h + ', ' + s + '%, ' + l + '%)';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "rgb(37, 99, 235)",
      modes: ["HEX + HSL breakdown","HEX only"],
      code: true,
      placeholder: "Enter RGB values (e.g. rgb(37, 99, 235) or 37, 99, 235)…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
