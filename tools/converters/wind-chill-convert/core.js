(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["wind-chill-convert"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);

  function convert(input, mode = 'Metric (°C, km/h)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "temp, windSpeed" (e.g., -5, 30 for °C, km/h).');
    const parts = t.split(/[,;\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "temperature, wind speed".');
    const temp = Number(parts[0].replace(/°?[cf]/i, '').trim());
    const wind = Number(parts[1].replace(/(?:km\/h|kmh|mph)/i, '').trim());
    if (!Number.isFinite(temp) || !Number.isFinite(wind) || wind < 0) throw new Error('Enter finite temperature and wind >= 0.');
    const imp = mode === 'Imperial (°F, mph)';
    const tempC = imp ? (temp - 32) * 5 / 9 : temp;
    const windKmh = imp ? wind * 1.609344 : wind;
    if (tempC > 10) throw new Error('Wind chill is defined only at temperatures <= 10 °C (50 °F).');
    if (windKmh < 4.8) throw new Error('Wind chill requires wind speed >= 4.8 km/h (3 mph).');
    const v16 = Math.pow(windKmh, 0.16);
    const wcC = cz(13.12 + 0.6215 * tempC - 11.37 * v16 + 0.3965 * tempC * v16);
    const wcF = cz(wcC * 9 / 5 + 32);
    return { tempC: Number(tempC.toFixed(2)), windKmh: Number(windKmh.toFixed(2)), windChillC: Number(wcC.toFixed(2)), windChillF: Number(wcF.toFixed(2)) };
  }

  function format(input, mode = 'Metric (°C, km/h)') {
    const r = convert(input, mode);
    return ['Air temperature  : ' + r.tempC + ' °C', 'Wind speed       : ' + r.windKmh + ' km/h', 'Wind chill (°C)  : ' + r.windChillC + ' °C', 'Wind chill (°F)  : ' + r.windChillF + ' °F'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '-5, 30', modes: ['Metric (°C, km/h)', 'Imperial (°F, mph)'], code: true, placeholder: 'Enter "temp, wind" (e.g., -5, 30 for °C, km/h)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));
