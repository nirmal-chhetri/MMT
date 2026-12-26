(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["led-resistor"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const E24 = [1.0,1.1,1.2,1.3,1.5,1.6,1.8,2.0,2.2,2.4,2.7,3.0,3.3,3.6,3.9,4.3,4.7,5.1,5.6,6.2,6.8,7.5,8.2,9.1];
  const RATINGS = [0.125, 0.25, 0.5, 1, 2, 5, 10];
  const encoder = new TextEncoder();

  function nextE24(ohms) {
    const exp = Math.floor(Math.log10(ohms));
    const base = Math.pow(10, exp);
    for (const v of E24) {
      const cand = Number((v * base).toPrecision(6));
      if (cand >= ohms - 1e-9) return cand;
    }
    return Number((10 * base).toPrecision(6));
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "Vs(V), Vf(V), If(mA)" (optional 4th: series LED count), e.g., 5, 2.0, 20.');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) throw new Error('Enter 3 or 4 values: "Vs, Vf, If(mA)" [, count].');
    const [vs, vf, ifMa, count = 1] = parts.map(p => {
      const s = p.replace(/^[a-zA-Z ]*[:=]\s*/, '').replace(/(?:v|mv|ma)$/i, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Invalid number: "' + p + '".');
      return Number(s);
    });
    if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error('LED count must be an integer between 1 and 100.');
    if (vs <= 0 || vf <= 0 || ifMa <= 0) throw new Error('Voltages and current must be greater than 0.');
    const drop = vs - vf * count;
    if (drop <= 0) throw new Error('Supply voltage Vs must exceed total LED forward voltage (' + (vf * count) + ' V).');
    const amps = ifMa / 1000;
    const exactOhms = drop / amps;
    const e24Ohms = nextE24(exactOhms);
    const actualMa = (drop / e24Ohms) * 1000;
    const powerW = (drop * drop) / e24Ohms;
    const recommendedW = RATINGS.find(w => w >= powerW * 2) || Math.ceil(powerW * 2);
    return {
      vs, vf, count, targetMa: ifMa,
      exactOhms: Number(exactOhms.toFixed(2)),
      e24Ohms,
      actualMa: Number(actualMa.toFixed(2)),
      powerMw: Number((powerW * 1000).toFixed(2)),
      recommendedWatts: recommendedW
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Exact resistor   : ' + r.exactOhms + ' Ω',
      'Next E24 value   : ' + r.e24Ohms + ' Ω',
      'Actual LED mA    : ' + r.actualMa + ' mA (target ' + r.targetMa + ' mA)',
      'Resistor power   : ' + r.powerMw + ' mW',
      'Min rating (2×)  : ' + r.recommendedWatts + ' W'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '5, 2.0, 20',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "Vs(V), Vf(V), If(mA)" [, count] (e.g., 5, 2.0, 20)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
