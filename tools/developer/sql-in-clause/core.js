(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sql-in-clause"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function buildSqlIn(input, mode = 'Quoted strings') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const raw = input.trim();
    if (!raw) throw new Error('Paste one value per line (or comma-separated values).');
    const parts = /\r?\n/.test(raw) ? raw.split(/\r?\n/) : raw.split(',');
    const seen = new Set(), items = [];
    for (const p of parts) {
      const v = p.trim();
      if (!v || seen.has(v)) continue;
      seen.add(v);
      items.push(v);
    }
    if (!items.length) throw new Error('No non-empty values found.');
    const formatted = items.map(v => {
      if (mode === 'Numbers') {
        if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v)) throw new Error(`Non-numeric value "${v}" cannot be used in Numbers mode.`);
        return v;
      }
      if (mode === 'Double-quoted') return '"' + v.replace(/"/g, '""') + '"';
      return "'" + v.replace(/'/g, "''") + "'";
    });
    const single = `IN (${formatted.join(', ')})`;
    return single.length <= 80 ? single : `IN (\n  ${formatted.join(',\n  ')}\n)`;
  }
  return { MAX_INPUT_BYTES, buildSqlIn, panelConfig: {
    sample: "ord_1001\nord_1002\no'connor\nord_1001", modes: ['Quoted strings', 'Numbers', 'Double-quoted'], code: true,
    placeholder: 'One value per line or comma-separated…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: buildSqlIn
  } };
}));
