(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-xml"] = factory();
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
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  function safeName(k) {
    let n = String(k).replace(/[^A-Za-z0-9_.-]+/g, '_');
    if (!n || !/^[A-Za-z_]/.test(n) || /^xml/i.test(n)) n = 'item_' + n;
    return n;
  }
  function toXml(val, tag, indent, pretty, depth) {
    if (depth > 32) throw new Error('JSON nesting exceeds 32 levels.');
    const t = safeName(tag);
    const pad = pretty ? '  '.repeat(indent) : '';
    const nl = pretty ? '\n' : '';
    if (val === null || val === undefined) return pad + '<' + t + ' />';
    if (typeof val !== 'object') return pad + '<' + t + '>' + esc(val) + '</' + t + '>';
    if (Array.isArray(val)) {
      if (!val.length) return pad + '<' + t + ' />';
      return val.map(v => toXml(v, t, indent, pretty, depth + 1)).join(nl);
    }
    const keys = Object.keys(val);
    for (const k of keys) if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
    if (!keys.length) return pad + '<' + t + ' />';
    const inner = keys.map(k => toXml(val[k], k, indent + 1, pretty, depth + 1)).join(nl);
    return pad + '<' + t + '>' + nl + inner + nl + pad + '</' + t + '>';
  }
  function run(input, mode = 'Pretty XML (2 spaces)') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const pretty = !mode.startsWith('Compact');
    const nl = pretty ? '\n' : '';
    let body;
    if (data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length === 1) {
      const k = Object.keys(data)[0];
      if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
      body = toXml(data[k], k, 0, pretty, 0);
    } else {
      body = toXml(data, 'root', 0, pretty, 0);
    }
    return assertOutput('<?xml version="1.0" encoding="UTF-8"?>' + nl + body);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"project\":{\"name\":\"MMT\",\"offline\":true,\"tags\":[\"local\",\"fast\"]}}",
      modes: ["Pretty XML (2 spaces)","Compact XML"],
      code: true,
      placeholder: "Paste JSON object or array to convert to XML…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
