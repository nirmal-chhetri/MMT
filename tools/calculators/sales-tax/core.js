(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['sales-tax'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n;
  }

  function fmtMoney(n) {
    return cleanZero(Number(cleanZero(n).toFixed(2))).toFixed(2);
  }

  function fmtPct(n) {
    return `${String(cleanZero(Number(cleanZero(n).toFixed(4))))}%`;
  }

  function parseToken(raw, label, allowPct) {
    const s = raw.trim().replace(/^[$€£¥]/, '').replace(/,/g, '');
    const re = allowPct
      ? /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)%?$/
      : /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/;
    const m = re.exec(s);
    if (!m) throw new Error(`Enter a valid number for ${label}.`);
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error(`${label} must be a finite number.`);
    return cleanZero(val);
  }

  function calculateSalesTax(input, mode = 'Add Tax (Exclusive → Inclusive)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter "amount, rate%" (e.g., 100, 8.25%).');

    const parts = trimmed.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) {
      throw new Error('Enter exactly two values: "amount, rate%" (e.g., 100, 8.25%).');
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

    let amount, rate;
    if (hasKeys) {
      const amtRaw = keyed.amount ?? keyed.price ?? keyed.subtotal ?? keyed.total;
      const rateRaw = keyed.rate ?? keyed.tax ?? keyed.vat;
      if (amtRaw === undefined || rateRaw === undefined) {
        throw new Error('Provide both "amount" and "rate" (e.g., amount=100, rate=8.25%).');
      }
      amount = parseToken(amtRaw, 'amount', false);
      rate = parseToken(rateRaw, 'tax rate', true);
    } else {
      amount = parseToken(parts[0], 'amount', false);
      rate = parseToken(parts[1], 'tax rate', true);
    }

    if (amount < 0) throw new Error('Amount cannot be negative.');
    if (rate < 0 || rate > 1000) throw new Error('Tax rate must be between 0% and 1000%.');

    const factor = 1 + rate / 100;
    const addTax = {
      subtotal: amount,
      tax: cleanZero(amount * (rate / 100)),
      total: cleanZero(amount * factor)
    };
    const reverseTax = {
      total: amount,
      subtotal: cleanZero(amount / factor),
      tax: cleanZero(amount - amount / factor)
    };

    if (!Number.isFinite(addTax.total) || !Number.isFinite(reverseTax.subtotal)) {
      throw new Error('Amount is too large to calculate.');
    }

    return { mode, amount, rate, addTax, reverseTax };
  }

  function formatSalesTax(input, mode = 'Add Tax (Exclusive → Inclusive)') {
    const r = calculateSalesTax(input, mode);
    if (mode === 'Reverse Extract (Inclusive → Pre-tax)') {
      return [
        ['Tax-inclusive total', fmtMoney(r.reverseTax.total)],
        ['Tax rate', fmtPct(r.rate)],
        ['Pre-tax subtotal', fmtMoney(r.reverseTax.subtotal)],
        ['Extracted tax', fmtMoney(r.reverseTax.tax)]
      ].map(([k, v]) => `${k.padEnd(20)}: ${v}`).join('\n');
    }
    if (mode === 'Both') {
      return [
        `Tax rate            : ${fmtPct(r.rate)}`,
        '',
        'Add Tax (Exclusive → Inclusive)',
        `Pre-tax subtotal    : ${fmtMoney(r.addTax.subtotal)}`,
        `Tax added           : ${fmtMoney(r.addTax.tax)}`,
        `Total with tax      : ${fmtMoney(r.addTax.total)}`,
        '',
        'Reverse Extract (Inclusive → Pre-tax)',
        `Tax-inclusive total : ${fmtMoney(r.reverseTax.total)}`,
        `Pre-tax subtotal    : ${fmtMoney(r.reverseTax.subtotal)}`,
        `Extracted tax       : ${fmtMoney(r.reverseTax.tax)}`
      ].join('\n');
    }
    return [
      ['Pre-tax subtotal', fmtMoney(r.addTax.subtotal)],
      ['Tax rate', fmtPct(r.rate)],
      ['Tax amount', fmtMoney(r.addTax.tax)],
      ['Total with tax', fmtMoney(r.addTax.total)]
    ].map(([k, v]) => `${k.padEnd(20)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    calculateSalesTax,
    formatSalesTax,
    panelConfig: {
      sample: '100, 8.25%',
      modes: ['Add Tax (Exclusive → Inclusive)', 'Reverse Extract (Inclusive → Pre-tax)', 'Both'],
      code: true,
      placeholder: 'Enter "amount, rate%" (e.g., 100, 8.25% or amount=120, rate=20%)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatSalesTax
    }
  };
}));
