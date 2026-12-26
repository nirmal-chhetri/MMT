(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.color = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 1024;
  const encoder = new TextEncoder();

  function convertColor(input) {
    if (typeof input !== 'string') {
      throw new Error('Use 3 or 6 hex digits, such as #315BEA.');
    }
    if (encoder.encode(input).length > maxInputBytes) {
      throw new Error('Input exceeds 1,024 bytes. Enter a 3- or 6-digit hex color.');
    }
    let hex = input.trim().replace(/^#/, '');
    if (hex.length === 3) hex = hex.replace(/./g, digit => digit + digit);
    if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error('Use 3 or 6 hex digits, such as #315BEA.');
    const bytes = hex.match(/../g).map(pair => parseInt(pair, 16));
    const [red, green, blue] = bytes.map(channel => channel / 255);
    const high = Math.max(red, green, blue);
    const low = Math.min(red, green, blue);
    const range = high - low;
    const light = (high + low) / 2;
    let hue = 0;
    if (range) {
      if (red === high) hue = (green - blue) / range;
      else if (green === high) hue = 2 + (blue - red) / range;
      else hue = 4 + (red - green) / range;
    }
    const saturation = range ? range / (1 - Math.abs(2 * light - 1)) : 0;
    return {
      HEX: '#' + hex.toUpperCase(),
      RGB: 'rgb(' + bytes.join(', ') + ')',
      HSL: 'hsl(' + Math.round(hue * 60 + 360) % 360 + ', ' + Math.round(saturation * 100) + '%, ' + Math.round(light * 100) + '%)'
    };
  }

  const panelConfig = {
    maxInputBytes,
    sample: '#315bea',
    placeholder: '#315BEA',
    run: convertColor
  };

  return { convertColor, maxInputBytes, panelConfig };
}));
