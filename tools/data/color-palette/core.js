(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["color-palette"] = factory();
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

function hexToRgb(str) {
    let h = str.trim().replace(/^#/, '');
    if (h.length === 3) h = h.replace(/./g, c => c + c);
    if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error('Enter a valid 3- or 6-digit hex color such as #2557DB.');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(r, g, b) {
    const c = x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
    return ('#' + c(r) + c(g) + c(b)).toUpperCase();
  }
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
    let h = 0, s = 0;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
      h *= 60;
    }
    return [h, s, l];
  }
  function hslToHex(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  function run(input, mode = 'Tints & shades (100–900)') {
    assertInput(input);
    const [r, g, b] = hexToRgb(input);
    const [h, s, l] = rgbToHsl(r, g, b);
    const steps = [[100,0.92],[200,0.82],[300,0.70],[400,0.58],[500,l],[600,l*0.82],[700,l*0.64],[800,l*0.46],[900,l*0.30]];
    if (mode === 'Color harmonies') {
      return [
        'Base:             ' + rgbToHex(r, g, b),
        'Complementary:    ' + hslToHex(h + 180, s, l),
        'Analogous (-30°): ' + hslToHex(h - 30, s, l),
        'Analogous (+30°): ' + hslToHex(h + 30, s, l),
        'Triadic (+120°):  ' + hslToHex(h + 120, s, l),
        'Triadic (+240°):  ' + hslToHex(h + 240, s, l)
      ].join('\n');
    }
    if (mode === 'CSS custom properties') {
      return ':root {\n' + steps.map(([k, lv]) => '  --brand-' + k + ': ' + hslToHex(h, s, Math.min(0.96, Math.max(0.08, lv))) + ';').join('\n') + '\n}';
    }
    return steps.map(([k, lv]) => k + ': ' + hslToHex(h, s, Math.min(0.96, Math.max(0.08, lv)))).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "#2557DB",
      modes: ["Tints & shades (100–900)","Color harmonies","CSS custom properties"],
      code: true,
      placeholder: "Enter a 3- or 6-digit hex color (e.g. #2557DB)…",
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
