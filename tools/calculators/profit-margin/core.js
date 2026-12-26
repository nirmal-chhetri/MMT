(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['profit-margin'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n;
  }

  function fmtMoney(n) {
    const c = cleanZero(n);
    const fixed = Number(c.toFixed(2));
    return cleanZero(fixed).toFixed(2);
  }

  function fmtPct(n) {
    if (n === null) return 'N/A (cost is 0)';
    const c = cleanZero(n);
    return `${String(cleanZero(Number(c.toFixed(4))))}%`;
  }

  function parseNumberToken(raw, label, allowPercent = false) {
    const s = raw.trim().replace(/^[$€£¥]/, '').replace(/,/g, '');
    const re = allowPercent
      ? /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%)?$/
      : /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/;
    const m = re.exec(s);
    if (!m) throw new Error(`Enter a valid number for ${label}.`);
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error(`${label} must be a finite number.`);
    return { val: cleanZero(val), hasPct: Boolean(m[2]) };
  }

  function calculateMargin(input, mode = 'Auto') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter "cost, revenue" (e.g., 60, 100) or "cost, margin%" (e.g., 60, 40%).');

    const parts = trimmed.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) {
      throw new Error('Enter exactly two values: "cost, revenue" or "cost, margin%" (e.g., 60, 100).');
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

    let cost, secondTok, kind;
    if (hasKeys) {
      if (keyed.cost === undefined) throw new Error('Missing "cost" field (e.g., cost=60, revenue=100).');
      cost = parseNumberToken(keyed.cost, 'cost', false).val;
      if (keyed.revenue !== undefined || keyed.price !== undefined) {
        secondTok = parseNumberToken(keyed.revenue ?? keyed.price, 'revenue', false);
        kind = 'revenue';
      } else if (keyed.margin !== undefined) {
        secondTok = parseNumberToken(keyed.margin, 'margin', true);
        kind = 'margin';
      } else if (keyed.markup !== undefined) {
        secondTok = parseNumberToken(keyed.markup, 'markup', true);
        kind = 'markup';
      } else {
        throw new Error('Provide "revenue", "margin", or "markup" alongside "cost".');
      }
    } else {
      cost = parseNumberToken(parts[0], 'cost', false).val;
      secondTok = parseNumberToken(parts[1], 'second value', true);
      if (mode === 'From Cost & Revenue') kind = 'revenue';
      else if (mode === 'From Cost & Margin %') kind = 'margin';
      else if (mode === 'From Cost & Markup %') kind = 'markup';
      else kind = secondTok.hasPct ? 'margin' : 'revenue';
    }

    if (cost < 0) throw new Error('Cost cannot be negative.');

    let revenue, profit, marginPct, markupPct;
    if (kind === 'revenue') {
      revenue = secondTok.val;
      if (revenue <= 0) throw new Error('Revenue must be greater than 0.');
      profit = cleanZero(revenue - cost);
      marginPct = cleanZero((profit / revenue) * 100);
      markupPct = cost > 0 ? cleanZero((profit / cost) * 100) : null;
    } else if (kind === 'margin') {
      marginPct = secondTok.val;
      if (marginPct >= 100) throw new Error('Gross margin must be less than 100%.');
      if (marginPct < -10000) throw new Error('Gross margin is out of range.');
      revenue = cleanZero(cost / (1 - marginPct / 100));
      profit = cleanZero(revenue - cost);
      markupPct = cost > 0 ? cleanZero((profit / cost) * 100) : null;
    } else {
      markupPct = secondTok.val;
      if (markupPct < -100) throw new Error('Markup cannot be less than -100%.');
      revenue = cleanZero(cost * (1 + markupPct / 100));
      profit = cleanZero(revenue - cost);
      marginPct = revenue > 0 ? cleanZero((profit / revenue) * 100) : 0;
    }

    if (!Number.isFinite(revenue) || !Number.isFinite(profit) || !Number.isFinite(marginPct)) {
      throw new Error('Calculated values exceed safe numeric limits.');
    }

    return { kind, cost, revenue, profit, marginPct, markupPct };
  }

  function formatMargin(input, mode = 'Auto') {
    const r = calculateMargin(input, mode);
    const rows = [
      ['Cost', fmtMoney(r.cost)],
      ['Revenue (Price)', fmtMoney(r.revenue)],
      ['Gross profit', fmtMoney(r.profit)],
      ['Profit margin', fmtPct(r.marginPct)],
      ['Markup', fmtPct(r.markupPct)]
    ];
    return rows.map(([k, v]) => `${k.padEnd(18)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    calculateMargin,
    formatMargin,
    panelConfig: {
      sample: '60, 100',
      modes: ['Auto', 'From Cost & Revenue', 'From Cost & Margin %', 'From Cost & Markup %'],
      code: true,
      placeholder: 'Enter "cost, revenue" (60, 100) or "cost, margin%" (60, 40%)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatMargin
    }
  };
}));
