(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cmyk-to-rgb"] = factory();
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

function run(input, mode = 'CMYK (%) to RGB & HEX') {
    assertInput(input);
    if (mode.startsWith('HEX')) {
      const [r, g, b] = parseHexRgb(input);
      const rp = r / 255, gp = g / 255, bp = b / 255;
      const k = 1 - Math.max(rp, gp, bp);
      const c = k === 1 ? 0 : (1 - rp - k) / (1 - k);
      const m = k === 1 ? 0 : (1 - gp - k) / (1 - k);
      const y = k === 1 ? 0 : (1 - bp - k) / (1 - k);
      const p = v => normZero((v * 100).toFixed(1)) + '%';
      return 'CMYK: cmyk(' + [c, m, y, k].map(p).join(', ') + ')\nHEX:  ' + toHex([r, g, b]);
    }
    const nums = (input.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    if (nums.length < 4) throw new Error('Enter four CMYK percentages (0–100), e.g. "84, 58, 0, 8".');
    const [c, m, y, k] = nums.slice(0, 4);
    if ([c, m, y, k].some(v => v < 0 || v > 100)) throw new Error('CMYK values must be between 0 and 100%.');
    const rgb = [
      Math.round(255 * (1 - c / 100) * (1 - k / 100)),
      Math.round(255 * (1 - m / 100) * (1 - k / 100)),
      Math.round(255 * (1 - y / 100) * (1 - k / 100))
    ];
    return 'HEX:  ' + toHex(rgb) + '\nRGB:  rgb(' + rgb.join(', ') + ')\nCMYK: ' + [c, m, y, k].map(v => normZero(v) + '%').join(', ');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "84, 58, 0, 8",
      modes: ["CMYK (%) to RGB & HEX","HEX / RGB to CMYK (%)"],
      code: true,
      placeholder: "Enter C, M, Y, K percentages (0–100) or #hex color…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
