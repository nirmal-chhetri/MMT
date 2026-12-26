(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["heat-index-convert"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function convert(input, mode = 'Fahrenheit (°F, RH%)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "temp, humidity%" (e.g., 90, 65% in °F or 32, 65% in °C).');
    const parts = t.split(/[,;\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "temperature, relativeHumidity%".');
    const rawT = Number(parts[0].replace(/°?[cf]/i, '').trim());
    const rh = Number(parts[1].replace(/%$/, '').trim());
    if (!Number.isFinite(rawT) || !Number.isFinite(rh) || rh < 0 || rh > 100) {
      throw new Error('Humidity must be between 0% and 100%.');
    }
    const T = mode === 'Celsius (°C, RH%)' ? rawT * 9 / 5 + 32 : rawT;
    if (T < 80) throw new Error('NOAA Heat Index applies at temperatures >= 80 °F (26.7 °C).');
    const R = rh;
    const hiF = -42.379 + 2.04901523 * T + 10.14333127 * R - 0.22475541 * T * R
      - 0.00683783 * T * T - 0.05481717 * R * R + 0.00122874 * T * T * R
      + 0.00085282 * T * R * R - 0.00000199 * T * T * R * R;
    const hiC = (hiF - 32) * 5 / 9;
    const level = hiF < 90 ? 'Caution' : hiF < 103 ? 'Extreme Caution' : hiF < 125 ? 'Danger' : 'Extreme Danger';
    return { tempF: Number(T.toFixed(1)), humidityPct: rh, heatIndexF: Number(hiF.toFixed(1)), heatIndexC: Number(hiC.toFixed(1)), advisory: level };
  }

  function format(input, mode = 'Fahrenheit (°F, RH%)') {
    const r = convert(input, mode);
    return ['Air temperature  : ' + r.tempF + ' °F (RH ' + r.humidityPct + '%)', 'Heat index (°F)  : ' + r.heatIndexF + ' °F', 'Heat index (°C)  : ' + r.heatIndexC + ' °C', 'NOAA advisory    : ' + r.advisory].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '90, 65%', modes: ['Fahrenheit (°F, RH%)', 'Celsius (°C, RH%)'], code: true, placeholder: 'Enter "temp, humidity%" (e.g., 90, 65%)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));
