(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ohms-law"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const PREFIX = Object.assign(Object.create(null), { n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, '': 1, k: 1e3, M: 1e6, G: 1e9 });
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);

  function fmtEng(val, unit) {
    const c = cz(val);
    const a = Math.abs(c);
    if (a === 0) return '0 ' + unit;
    if (a >= 1e6) return Number((c / 1e6).toFixed(4)) + ' M' + unit;
    if (a >= 1e3) return Number((c / 1e3).toFixed(4)) + ' k' + unit;
    if (a < 1e-3) return Number((c * 1e6).toFixed(4)) + ' µ' + unit;
    if (a < 1) return Number((c * 1e3).toFixed(4)) + ' m' + unit;
    return Number(c.toFixed(6)) + ' ' + unit;
  }

  function parseVal(raw, unitChars) {
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([nuµmkMG]?)([a-zA-ZΩ]*)$/.exec(raw.trim());
    if (!m) throw new Error('Invalid electrical value: "' + raw + '".');
    const n = Number(m[1]);
    if (!Number.isFinite(n)) throw new Error('Value must be finite.');
    const p = m[2] === 'm' && m[3] === '' ? 'm' : m[2];
    const mult = PREFIX[p] !== undefined ? PREFIX[p] : (PREFIX[p.toLowerCase()] || 1);
    if (m[3] && !unitChars.includes(m[3].toLowerCase())) {
      throw new Error('Unexpected unit "' + m[2] + m[3] + '".');
    }
    return cz(n * mult);
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter any 2 of V, I, R, P (e.g., V=12, R=470 or V=5, I=20mA).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Provide exactly 2 known values from V, I, R, P (e.g., V=12, R=470).');

    const known = Object.create(null);
    const unitHint = { v: ['v', 'volt', 'volts'], i: ['a', 'amp', 'amps'], r: ['ohm', 'ohms', 'ω', 'r'], p: ['w', 'watt', 'watts'] };
    for (const part of parts) {
      const kv = /^([virpVIRP])\s*[:=]\s*(.+)$/.exec(part);
      if (!kv) throw new Error('Use key=value format with V, I, R, or P (e.g., V=12, R=470).');
      const k = kv[1].toLowerCase();
      if (known[k] !== undefined) throw new Error('Duplicate parameter "' + k.toUpperCase() + '".');
      known[k] = parseVal(kv[2], unitHint[k]);
    }

    let V = known.v, I = known.i, R = known.r, P = known.p;
    if (R !== undefined && R <= 0) throw new Error('Resistance R must be greater than 0 Ω.');
    if (P !== undefined && P < 0) throw new Error('Power P cannot be negative.');

    if (V !== undefined && I !== undefined) {
      if (I === 0) throw new Error('Current I cannot be 0 when solving for resistance.');
      R = V / I; P = V * I;
      if (R < 0) throw new Error('Voltage and current must share the same sign for passive resistance.');
    } else if (V !== undefined && R !== undefined) {
      I = V / R; P = (V * V) / R;
    } else if (I !== undefined && R !== undefined) {
      V = I * R; P = I * I * R;
    } else if (P !== undefined && V !== undefined) {
      if (V === 0) throw new Error('Voltage V cannot be 0 when solving from P and V.');
      I = P / V; R = (V * V) / P;
      if (!Number.isFinite(R)) throw new Error('Power P must be > 0 to solve for resistance.');
    } else if (P !== undefined && I !== undefined) {
      if (I === 0) throw new Error('Current I cannot be 0 when solving from P and I.');
      V = P / I; R = P / (I * I);
    } else {
      V = Math.sqrt(P * R); I = Math.sqrt(P / R);
    }

    if (![V, I, R, P].every(Number.isFinite)) throw new Error('Calculated values exceed safe numeric limits.');
    return { V: cz(V), I: cz(I), R: cz(R), P: cz(P) };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Voltage (V)      : ' + fmtEng(r.V, 'V') + ' (' + Number(r.V.toFixed(6)) + ' V)',
      'Current (I)      : ' + fmtEng(r.I, 'A') + ' (' + Number(r.I.toFixed(6)) + ' A)',
      'Resistance (R)   : ' + fmtEng(r.R, 'Ω') + ' (' + Number(r.R.toFixed(6)) + ' Ω)',
      'Power (P)        : ' + fmtEng(r.P, 'W') + ' (' + Number(r.P.toFixed(6)) + ' W)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: 'V=12, R=470',
      modes: ['Solve V, I, R, P'],
      code: true,
      placeholder: 'Enter any 2 of V, I, R, P (e.g., V=12, R=470 or V=5, I=20mA)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
