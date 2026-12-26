(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dew-point-convert"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);

  function convert(input, mode = 'Celsius (°C, RH%)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "temp, humidity%" (e.g., 25, 60%).');
    const parts = t.split(/[,;\n]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "temperature, relativeHumidity%".');
    const rawT = Number(parts[0].replace(/°?[cf]/i, '').trim());
    const rh = Number(parts[1].replace(/%$/, '').trim());
    if (!Number.isFinite(rawT) || !Number.isFinite(rh) || rh <= 0 || rh > 100) {
      throw new Error('Relative humidity must be > 0% and <= 100%.');
    }
    const T = mode === 'Fahrenheit (°F, RH%)' ? (rawT - 32) * 5 / 9 : rawT;
    if (T < -60 || T > 80) throw new Error('Temperature must be between -60 °C and 80 °C.');
    const a = 17.625, b = 243.04;
    const gamma = Math.log(rh / 100) + (a * T) / (b + T);
    const dpC = cz((b * gamma) / (a - gamma));
    const dpF = cz(dpC * 9 / 5 + 32);
    return { tempC: Number(T.toFixed(2)), humidityPct: rh, dewPointC: Number(dpC.toFixed(2)), dewPointF: Number(dpF.toFixed(2)) };
  }

  function format(input, mode = 'Celsius (°C, RH%)') {
    const r = convert(input, mode);
    return ['Air temperature  : ' + r.tempC + ' °C (RH ' + r.humidityPct + '%)', 'Dew point (°C)   : ' + r.dewPointC + ' °C', 'Dew point (°F)   : ' + r.dewPointF + ' °F'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, convert, format,
    panelConfig: { sample: '25, 60%', modes: ['Celsius (°C, RH%)', 'Fahrenheit (°F, RH%)'], code: true, placeholder: 'Enter "temp, humidity%" (e.g., 25, 60%)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run: format }
  };
}));
