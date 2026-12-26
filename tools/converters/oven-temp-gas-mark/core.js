(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["oven-temp-gas-mark"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const GAS_TABLE = [
    ['1/4', 110], ['1/2', 120], ['1', 140], ['2', 150], ['3', 165],
    ['4', 180], ['5', 190], ['6', 200], ['7', 220], ['8', 230], ['9', 240], ['10', 260]
  ];

  function nearestGas(c) {
    let best = GAS_TABLE[0], diff = Infinity;
    for (const row of GAS_TABLE) {
      const d = Math.abs(row[1] - c);
      if (d < diff) { diff = d; best = row; }
    }
    return best[0];
  }

  function convert(input, mode = 'Celsius (°C)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim().toLowerCase();
    if (!t) throw new Error('Enter oven temp (e.g., 180 C, 350 F, or Gas Mark 4).');
    const gm = /^(?:gas\s*mark|gas|gm)\s*(1\/4|1\/2|\d+)$/.exec(t);
    let c;
    if (gm) {
      const row = GAS_TABLE.find(r => r[0] === gm[1]);
      if (!row) throw new Error('Gas Mark must be 1/4, 1/2, or 1–10.');
      c = row[1];
    } else if (mode === 'Gas Mark' && GAS_TABLE.some(r => r[0] === t)) {
      c = GAS_TABLE.find(r => r[0] === t)[1];
    } else {
      const m = /^(\d+(?:\.\d+)?)\s*(?:°\s*)?(c|f|fan)?$/.exec(t);
      if (!m) throw new Error('Enter valid oven temp like "180 C", "350 F", or "Gas Mark 4".');
      const v = Number(m[1]), u = m[2] || (mode === 'Fahrenheit (°F)' ? 'f' : mode === 'Fan / Convection (°C)' ? 'fan' : 'c');
      if (u === 'f') c = (v - 32) * 5 / 9;
      else if (u === 'fan') c = v + 20;
      else c = v;
    }
    if (c < 50 || c > 350) throw new Error('Oven temperature must be between 50 °C (122 °F) and 350 °C (662 °F).');
    return {
      celsius: Math.round(c),
      fanCelsius: Math.round(c - 20),
      fahrenheit: Math.round(c * 9 / 5 + 32),
      gasMark: nearestGas(c)
    };
  }

  function format(input, mode = 'Celsius (°C)') {
    const r = convert(input, mode);
    return [
      'Conventional °C  : ' + r.celsius + ' °C',
      'Fan / Convection : ' + r.fanCelsius + ' °C',
      'Fahrenheit °F    : ' + r.fahrenheit + ' °F',
      'UK Gas Mark      : Gas Mark ' + r.gasMark
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, GAS_TABLE, convert, format,
    panelConfig: { sample: '180 C', modes: ['Celsius (°C)', 'Fahrenheit (°F)', 'Fan / Convection (°C)', 'Gas Mark'], code: true, placeholder: 'Enter 180 C, 350 F, or Gas Mark 4…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));
