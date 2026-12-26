(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["voltage-divider"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const RM = Object.assign(Object.create(null), { '': 1, ohm: 1, ohms: 1, r: 1, k: 1e3, kohm: 1e3, m: 1e6, mohm: 1e6 });
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function parseR(raw) {
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-ZΩ]*)$/.exec(raw.replace(/^[rR][12]?\s*[:=]\s*/, '').trim());
    if (!m) throw new Error('Invalid resistance: "' + raw + '".');
    const k = m[2].replace(/Ω/g, 'ohm').toLowerCase();
    if (RM[k] === undefined) throw new Error('Unknown resistance unit "' + m[2] + '".');
    return Number(m[1]) * RM[k];
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "Vin, R1, R2" (e.g., 12, 10k, 10k).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 values: "Vin, R1, R2" (e.g., 12, 10k, 10k).');
    const vStr = parts[0].replace(/^v(?:in)?\s*[:=]\s*/i, '').replace(/v$/i, '').trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/.test(vStr)) throw new Error('Invalid Vin value.');
    const vin = Number(vStr), r1 = parseR(parts[1]), r2 = parseR(parts[2]);
    if (!Number.isFinite(vin) || !Number.isFinite(r1) || !Number.isFinite(r2)) throw new Error('Values must be finite.');
    if (r1 < 0 || r2 < 0 || r1 + r2 <= 0) throw new Error('Resistors must be >= 0 with R1 + R2 > 0.');
    const ratio = r2 / (r1 + r2);
    const vout = vin * ratio;
    const currentA = vin / (r1 + r2);
    const rth = (r1 * r2) / (r1 + r2);
    return {
      vin: cz(vin), r1: cz(r1), r2: cz(r2),
      vout: cz(vout), ratio: cz(ratio),
      currentMa: cz(currentA * 1000),
      powerR1Mw: cz(currentA * currentA * r1 * 1000),
      powerR2Mw: cz(currentA * currentA * r2 * 1000),
      theveninOhms: cz(rth)
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Output (Vout)    : ' + Number(r.vout.toFixed(6)) + ' V',
      'Ratio (Vout/Vin) : ' + Number(r.ratio.toFixed(6)) + ' (' + Number((r.ratio * 100).toFixed(2)) + '%)',
      'Divider current  : ' + Number(r.currentMa.toFixed(4)) + ' mA',
      'Power (R1 / R2)  : ' + Number(r.powerR1Mw.toFixed(4)) + ' mW / ' + Number(r.powerR2Mw.toFixed(4)) + ' mW',
      'Thevenin Rth     : ' + Number(r.theveninOhms.toFixed(4)) + ' Ω'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '12, 10k, 10k',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "Vin, R1, R2" (e.g., 12, 10k, 10k or 5, 1k, 2k)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
