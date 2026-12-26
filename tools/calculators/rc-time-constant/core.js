(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rc-time-constant"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const R_MULT = Object.assign(Object.create(null), { '': 1, ohm: 1, ohms: 1, r: 1, k: 1e3, kohm: 1e3, m: 1e6, mohm: 1e6, g: 1e9 });
  const C_MULT = Object.assign(Object.create(null), { f: 1, mf: 1e-3, uf: 1e-6, 'µf': 1e-6, u: 1e-6, nf: 1e-9, n: 1e-9, pf: 1e-12, p: 1e-12, '': 1e-6 });

  function fmtEng(v, unit) {
    if (v >= 1e6) return Number((v / 1e6).toFixed(4)) + ' M' + unit;
    if (v >= 1e3) return Number((v / 1e3).toFixed(4)) + ' k' + unit;
    if (v >= 1) return Number(v.toFixed(6)) + ' ' + unit;
    if (v >= 1e-3) return Number((v * 1e3).toFixed(4)) + ' m' + unit;
    if (v >= 1e-6) return Number((v * 1e6).toFixed(4)) + ' µ' + unit;
    return Number((v * 1e9).toFixed(4)) + ' n' + unit;
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "R, C" with SI prefixes (e.g., 10k, 100nF).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "R, C" (e.g., 10k, 100nF).');

    const rm = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-ZΩ]*)$/.exec(parts[0].replace(/^[rR]\s*[:=]\s*/, ''));
    const cm = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Zµ]*)$/.exec(parts[1].replace(/^[cC]\s*[:=]\s*/, ''));
    if (!rm || !cm) throw new Error('Use valid R and C values (e.g., 10k, 100nF).');
    const rKey = rm[2].replace(/Ω/g, 'ohm').toLowerCase();
    const cKey = cm[2].toLowerCase();
    if (R_MULT[rKey] === undefined) throw new Error('Unknown resistance unit "' + rm[2] + '".');
    if (C_MULT[cKey] === undefined) throw new Error('Unknown capacitance unit "' + cm[2] + '". Use F, mF, uF, nF, or pF.');
    const ohms = Number(rm[1]) * R_MULT[rKey];
    const farads = Number(cm[1]) * C_MULT[cKey];
    if (!Number.isFinite(ohms) || !Number.isFinite(farads) || ohms <= 0 || farads <= 0) {
      throw new Error('Resistance and capacitance must be greater than 0.');
    }
    const tau = ohms * farads;
    const fc = 1 / (2 * Math.PI * tau);
    return { ohms, farads, tauSeconds: tau, fiveTauSeconds: 5 * tau, cutoffHz: fc };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Resistance (R)   : ' + fmtEng(r.ohms, 'Ω'),
      'Capacitance (C)  : ' + fmtEng(r.farads, 'F'),
      'Time const (τ)   : ' + fmtEng(r.tauSeconds, 's') + ' (63.2% charged)',
      'Full charge (5τ) : ' + fmtEng(r.fiveTauSeconds, 's') + ' (99.3% charged)',
      'Cutoff freq (fc) : ' + fmtEng(r.cutoffHz, 'Hz') + ' (-3 dB)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '10k, 100nF',
      modes: ['Calculate'],
      code: true,
      placeholder: 'Enter "R, C" (e.g., 10k, 100nF or 1M, 1uF)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
