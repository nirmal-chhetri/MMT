(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["color-mix-blend"] = factory();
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

function run(input, mode = 'Mix at percentage (default 50%)') {
    assertInput(input);
    const cols = input.match(/#[0-9a-f]{3,6}\b/gi) || [];
    if (cols.length < 2) throw new Error('Enter two HEX colors separated by a comma (e.g. #2563eb, #f59e0b, 50).');
    const c1 = parseHexRgb(cols[0]), c2 = parseHexRgb(cols[1]);
    const mix = t => [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t].map(Math.round);
    if (mode.startsWith('5-step')) {
      return [0, 25, 50, 75, 100].map(p => String(p).padStart(3) + '%  ' + toHex(mix(p / 100))).join('\n');
    }
    const pctM = /(?:,|\s)(\d+(?:\.\d+)?)%?\s*$/.exec(input.trim());
    const pct = pctM ? Math.max(0, Math.min(100, Number(pctM[1]))) : 50;
    const res = mix(pct / 100);
    return [
      'Mixed (' + pct + '% B): ' + toHex(res) + '  rgb(' + res.join(', ') + ')',
      'CSS color-mix:  color-mix(in srgb, ' + toHex(c1) + ' ' + (100 - pct) + '%, ' + toHex(c2) + ' ' + pct + '%)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "#2563eb, #f59e0b, 50",
      modes: ["Mix at percentage (default 50%)","5-step blend ramp (0%–100%)"],
      code: true,
      placeholder: "Enter color1, color2, and optional % (e.g. #2563eb, #f59e0b, 50)…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
