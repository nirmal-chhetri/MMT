(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['contrast'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const encoder = new TextEncoder();

  function parseHexColor(input) {
    if (typeof input !== 'string') throw new TypeError('Color must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Color input exceeds the 1,024 byte limit.');
    }
    let hex = input.trim().replace(/^#/, '');
    if (hex.length === 3) {
      hex = hex.replace(/./g, ch => ch + ch);
    }
    if (!/^[0-9a-f]{6}$/i.test(hex)) {
      throw new Error('Use 3 or 6 hex digits, such as #2557DB or #FFF.');
    }
    return {
      hex: '#' + hex.toUpperCase(),
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16)
    };
  }

  function linearizeChannel(channel255) {
    const srgb = channel255 / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  }

  function relativeLuminance(r, g, b) {
    return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
  }

  function evaluateContrast(fgInput, bgInput) {
    const fg = parseHexColor(fgInput);
    const bg = parseHexColor(bgInput);
    const lum1 = relativeLuminance(fg.r, fg.g, fg.b);
    const lum2 = relativeLuminance(bg.r, bg.g, bg.b);
    const lighter = Math.max(lum1, lum2);
    const darker = Math.min(lum1, lum2);
    const ratio = (lighter + 0.05) / (darker + 0.05);
    // Floor to 2 decimals per WCAG convention so a failing contrast never rounds up to 4.50:1 or 3.00:1.
    const ratioText = (Math.floor(ratio * 100) / 100).toFixed(2) + ':1';

    return {
      foreground: fg.hex,
      background: bg.hex,
      ratio,
      ratioText,
      aaNormal: ratio >= 4.5,
      aaaNormal: ratio >= 7,
      aaLarge: ratio >= 3,
      aaaLarge: ratio >= 4.5,
      aaUi: ratio >= 3
    };
  }

  return {
    MAX_INPUT_BYTES,
    parseHexColor,
    relativeLuminance,
    evaluateContrast
  };
}));
