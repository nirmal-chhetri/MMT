(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-markdown"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const esc = v => String(v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : v).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
  function run(input, mode = 'Left-aligned table') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    if (!Array.isArray(data) || !data.length) throw new Error('Provide a non-empty JSON array of objects.');
    const hdrSet = new Set();
    for (const item of data) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Every element must be a JSON object.');
      for (const k of Object.keys(item)) {
        if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
        hdrSet.add(k);
      }
    }
    const cols = [...hdrSet];
    const grid = [cols.map(esc), ...data.map(r => cols.map(c => esc(r[c])))];
    const rightNum = mode === 'Right-align numbers';
    const isNumCol = cols.map((c, ci) => rightNum && data.every(r => typeof r[c] === 'number'));
    if (mode === 'Compact table') {
      const sep = cols.map((_, ci) => isNumCol[ci] ? '---:' : '---');
      return assertOutput([grid[0], sep, ...grid.slice(1)].map(r => '| ' + r.join(' | ') + ' |').join('\n'));
    }
    const widths = cols.map((_, ci) => Math.max(3, ...grid.map(r => r[ci].length)));
    const fmtRow = r => '| ' + r.map((v, ci) => isNumCol[ci] ? v.padStart(widths[ci]) : v.padEnd(widths[ci])).join(' | ') + ' |';
    const sep = '| ' + widths.map((w, ci) => isNumCol[ci] ? '-'.repeat(w - 1) + ':' : '-'.repeat(w)).join(' | ') + ' |';
    return assertOutput([fmtRow(grid[0]), sep, ...grid.slice(1).map(fmtRow)].join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "[{\"tool\":\"JSON Formatter\",\"tier\":0,\"offline\":true},{\"tool\":\"CSV Stats\",\"tier\":2,\"offline\":true}]",
      modes: ["Left-aligned table","Right-align numbers","Compact table"],
      code: true,
      placeholder: "Paste a JSON array of objects…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
