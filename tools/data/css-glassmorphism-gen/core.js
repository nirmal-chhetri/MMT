(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["css-glassmorphism-gen"] = factory();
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

function run(input, mode = 'Light frosted glass') {
    assertInput(input);
    const dark = mode.startsWith('Dark');
    const hex = /#[0-9a-f]{3,6}\b/i.exec(input)?.[0] || (dark ? '#0f172a' : '#ffffff');
    const [r, g, b] = parseHexRgb(hex);
    const op = Math.max(0.02, Math.min(0.95, Number(/opacity\s*:\s*([0-9.]+)/i.exec(input)?.[1] ?? (dark ? 0.45 : 0.18))));
    const blur = Math.max(0, Math.min(60, Number(/blur\s*:\s*([0-9.]+)/i.exec(input)?.[1] ?? 14)));
    return [
      '.glass {',
      '  background: rgba(' + r + ', ' + g + ', ' + b + ', ' + op + ');',
      '  backdrop-filter: blur(' + blur + 'px) saturate(160%);',
      '  -webkit-backdrop-filter: blur(' + blur + 'px) saturate(160%);',
      '  border: 1px solid rgba(' + r + ', ' + g + ', ' + b + ', ' + Math.min(0.5, Number((op + 0.14).toFixed(2))) + ');',
      '  border-radius: 16px;',
      '  box-shadow: 0 8px 32px rgba(0, 0, 0, ' + (dark ? '0.35' : '0.12') + ');',
      '}'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "color: #ffffff\nopacity: 0.18\nblur: 14",
      modes: ["Light frosted glass","Dark frosted glass"],
      code: true,
      placeholder: "Enter color (#hex), opacity (0–1), blur (px)…",
      limitText: 'Up to 16,384 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
