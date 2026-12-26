(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['roi'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n;
  }

  function fmtMoney(n) {
    const c = cleanZero(n);
    return cleanZero(Number(c.toFixed(2))).toFixed(2);
  }

  function fmtNum(n, digits = 4) {
    const c = cleanZero(n);
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function parseAmount(raw, label) {
    const s = raw.trim().replace(/^[$€£¥]/, '').replace(/\s*(?:years?|yrs?|y)$/i, '').replace(/,/g, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/.test(s)) {
      throw new Error(`Enter a valid number for ${label}.`);
    }
    const val = Number(s);
    if (!Number.isFinite(val)) throw new Error(`${label} must be a finite number.`);
    return cleanZero(val);
  }

  function calculateRoi(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter "initial, final" or "initial, final, years" (e.g., 10000, 14500, 3).');

    const parts = trimmed.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) {
      throw new Error('Enter 2 or 3 values: "initial, final" or "initial, final, years".');
    }

    const keyed = Object.create(null);
    let hasKeys = false;
    for (const part of parts) {
      const kv = /^([a-zA-Z]+)\s*[:=]\s*(.+)$/.exec(part);
      if (kv) {
        hasKeys = true;
        keyed[kv[1].toLowerCase()] = kv[2].trim();
      }
    }

    let initial, finalVal, years = null;
    if (hasKeys) {
      if (keyed.initial === undefined || keyed.final === undefined) {
        throw new Error('Include both "initial" and "final" values (e.g., initial=10000, final=14500, years=3).');
      }
      initial = parseAmount(keyed.initial, 'initial investment');
      finalVal = parseAmount(keyed.final, 'final value');
      if (keyed.years !== undefined || keyed.period !== undefined) {
        years = parseAmount(keyed.years ?? keyed.period, 'years');
      }
    } else {
      initial = parseAmount(parts[0], 'initial investment');
      finalVal = parseAmount(parts[1], 'final value');
      if (parts.length === 3) years = parseAmount(parts[2], 'years');
    }

    if (initial <= 0) throw new Error('Initial investment must be greater than 0.');
    if (finalVal < 0) throw new Error('Final value cannot be negative.');
    if (years !== null && years <= 0) throw new Error('Investment period (years) must be greater than 0.');

    const netGain = cleanZero(finalVal - initial);
    const roiPct = cleanZero((netGain / initial) * 100);
    const multiple = cleanZero(finalVal / initial);

    let cagrPct = null;
    if (years !== null) {
      cagrPct = finalVal === 0
        ? -100
        : cleanZero((Math.pow(finalVal / initial, 1 / years) - 1) * 100);
      if (!Number.isFinite(cagrPct)) {
        throw new Error('Annualized CAGR exceeds safe numeric limits.');
      }
    }

    if (!Number.isFinite(roiPct) || !Number.isFinite(multiple)) {
      throw new Error('Calculated values exceed safe numeric limits.');
    }

    return { initial, finalValue: finalVal, years, netGain, roiPct, multiple, cagrPct };
  }

  function formatRoi(input, mode = 'Summary') {
    const r = calculateRoi(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const rows = [
      ['Initial amount', fmtMoney(r.initial)],
      ['Final value', fmtMoney(r.finalValue)],
      ['Net gain / loss', fmtMoney(r.netGain)],
      ['Total ROI', `${fmtNum(r.roiPct, 4)}%`],
      ['Return multiple', `${fmtNum(r.multiple, 4)}x`]
    ];
    if (r.years !== null) {
      rows.push(['Holding period', `${fmtNum(r.years, 4)} years`]);
      rows.push(['Annualized CAGR', `${fmtNum(r.cagrPct, 4)}%`]);
    }
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    calculateRoi,
    formatRoi,
    panelConfig: {
      sample: '10000, 14500, 3',
      modes: ['Summary', 'JSON'],
      code: true,
      placeholder: 'Enter "initial, final" or "initial, final, years" (e.g., 10000, 14500, 3)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatRoi
    }
  };
}));
