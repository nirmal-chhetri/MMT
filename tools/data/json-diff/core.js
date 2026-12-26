(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['json-diff'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_DEPTH = 32;
  const MAX_CHANGES = 5000;
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const enc = new TextEncoder();

  function fmtPath(base, k) {
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? `${base}.${k}` : `${base}[${JSON.stringify(k)}]`;
  }

  function diffValues(a, b, path, depth, out) {
    if (depth > MAX_DEPTH) throw new Error(`JSON nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
    if (out.length >= MAX_CHANGES) throw new Error(`Diff exceeds the ${MAX_CHANGES.toLocaleString()}-change limit.`);
    if (Object.is(a, b)) return;

    const aObj = a !== null && typeof a === 'object';
    const bObj = b !== null && typeof b === 'object';
    if (!aObj || !bObj || Array.isArray(a) !== Array.isArray(b)) {
      out.push({ op: 'change', path, before: a, after: b });
      return;
    }

    if (Array.isArray(a)) {
      const maxLen = Math.max(a.length, b.length);
      for (let i = 0; i < maxLen; i++) {
        const p = `${path}[${i}]`;
        if (i >= a.length) out.push({ op: 'add', path: p, after: b[i] });
        else if (i >= b.length) out.push({ op: 'remove', path: p, before: a[i] });
        else diffValues(a[i], b[i], p, depth + 1, out);
      }
      return;
    }

    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      if (BLOCKED.has(k)) throw new Error(`Unsafe key "${k}" is not permitted.`);
      const p = fmtPath(path, k);
      const inA = Object.prototype.hasOwnProperty.call(a, k);
      const inB = Object.prototype.hasOwnProperty.call(b, k);
      if (!inA) out.push({ op: 'add', path: p, after: b[k] });
      else if (!inB) out.push({ op: 'remove', path: p, before: a[k] });
      else diffValues(a[k], b[k], p, depth + 1, out);
    }
  }

  function compareJson(input, mode = 'Readable summary') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const sep = /\n---+\n/.exec(norm);
    if (!sep) {
      throw new Error('Separate the two JSON documents with a line containing "---".');
    }
    let left, right;
    try { left = JSON.parse(norm.slice(0, sep.index)); } catch { throw new Error('First JSON document is invalid.'); }
    try { right = JSON.parse(norm.slice(sep.index + sep[0].length)); } catch { throw new Error('Second JSON document is invalid.'); }

    const changes = [];
    diffValues(left, right, '$', 0, changes);

    if (mode === 'JSON report') {
      return JSON.stringify({ equal: changes.length === 0, count: changes.length, changes }, null, 2);
    }
    if (!changes.length) return 'No differences — both JSON values are structurally identical.';
    const counts = { add: 0, remove: 0, change: 0 };
    const lines = changes.map(c => {
      counts[c.op]++;
      if (c.op === 'add') return `+ ${c.path}: ${JSON.stringify(c.after)}`;
      if (c.op === 'remove') return `- ${c.path}: ${JSON.stringify(c.before)}`;
      return `~ ${c.path}: ${JSON.stringify(c.before)} -> ${JSON.stringify(c.after)}`;
    });
    return `Summary: +${counts.add} added, -${counts.remove} removed, ~${counts.change} changed\n\n${lines.join('\n')}`;
  }

  return {
    MAX_INPUT_BYTES, MAX_DEPTH, diffValues, compareJson,
    panelConfig: {
      sample: '{"app":"MMT","version":1,"features":["offline","csp"]}\n---\n{"app":"MMT","version":2,"features":["offline","csp","tier1"],"tools":100}',
      modes: ['Readable summary', 'JSON report'],
      code: true,
      placeholder: 'Paste first JSON, then a line with "---", then second JSON…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: compareJson
    }
  };
}));
