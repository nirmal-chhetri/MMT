(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["vat-gst"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const PRESETS = Object.assign(Object.create(null), {
    uk: 20, gb: 20, de: 19, fr: 20, es: 21, it: 22, nl: 21, au: 10, nz: 15, ca: 5, sg: 9, jp: 10, in: 18
  });
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);

  function calculate(input, mode = 'Add VAT / GST') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "amount, rate%" or "amount, countryCode" (e.g., 100, 20% or 100, UK).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "amount, rate%" or "amount, UK|DE|AU|IN|JP".');
    const amtStr = parts[0].replace(/^[$€£¥₹]/, '').replace(/,/g, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(amtStr)) throw new Error('Enter a valid amount.');
    const amount = Number(amtStr);
    if (!Number.isFinite(amount) || amount < 0) throw new Error('Amount cannot be negative.');

    const rRaw = parts[1].toLowerCase().replace(/%$/, '').trim();
    let rate;
    if (PRESETS[rRaw] !== undefined) rate = PRESETS[rRaw];
    else if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(rRaw)) rate = Number(rRaw);
    else throw new Error('Enter a numeric rate% or preset code (UK, DE, FR, AU, NZ, CA, SG, JP, IN).');
    if (rate < 0 || rate > 1000) throw new Error('VAT/GST rate must be between 0% and 1000%.');

    const factor = 1 + rate / 100;
    const netAdd = cz(amount), taxAdd = cz(amount * (rate / 100)), grossAdd = cz(amount * factor);
    const grossRem = cz(amount), netRem = cz(amount / factor), taxRem = cz(amount - netRem);
    return {
      mode, rate: cz(rate),
      add: { net: netAdd, tax: taxAdd, gross: grossAdd },
      remove: { net: netRem, tax: taxRem, gross: grossRem }
    };
  }

  function format(input, mode = 'Add VAT / GST') {
    const r = calculate(input, mode);
    if (mode === 'Remove VAT / GST') {
      return [
        'Gross amount     : ' + fm(r.remove.gross),
        'VAT / GST rate   : ' + r.rate + '%',
        'Net (pre-tax)    : ' + fm(r.remove.net),
        'VAT / GST part   : ' + fm(r.remove.tax)
      ].join('\n');
    }
    return [
      'Net amount       : ' + fm(r.add.net),
      'VAT / GST rate   : ' + r.rate + '%',
      'VAT / GST added  : ' + fm(r.add.tax),
      'Gross total      : ' + fm(r.add.gross)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, PRESETS, calculate, format,
    panelConfig: {
      sample: '100, UK',
      modes: ['Add VAT / GST', 'Remove VAT / GST'],
      code: true,
      placeholder: 'Enter "amount, rate%" or "amount, UK|DE|AU|IN|JP" (e.g., 100, UK)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
