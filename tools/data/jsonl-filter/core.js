(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["jsonl-filter"] = factory();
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
  function getPath(obj, pathStr) {
    const segs = pathStr.split('.');
    let cur = obj;
    for (const s of segs) {
      if (BLOCKED.has(s)) throw new Error('Unsafe path segment "' + s + '".');
      if (!cur || typeof cur !== 'object' || !Object.prototype.hasOwnProperty.call(cur, s)) return undefined;
      cur = cur[s];
    }
    return cur;
  }
  function run(input, mode = 'Output matching NDJSON') {
    assertInput(input);
    const norm = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('Put filter rule "key=value" (or !=, ~) on line 1, then "---", then NDJSON below.');
    const m = /^([^=!~]+?)(!=|=|~)(.*)$/.exec(norm.slice(0, sep).trim());
    if (!m) throw new Error('Filter rule must be "key=value", "key!=value", or "key~substring".');
    const [, pathSpec, op, needle] = m;
    const target = needle.trim().toLowerCase();
    const lines = norm.slice(sep + 5).split('\n').filter(l => l.trim());
    const matched = [];
    for (let i = 0; i < lines.length; i++) {
      let rec;
      try { rec = JSON.parse(lines[i]); } catch { throw new Error('Invalid JSON on line ' + (i + 1) + '.'); }
      const val = getPath(rec, pathSpec.trim());
      const str = val === undefined ? '' : String(val).toLowerCase();
      const hit = op === '=' ? (val !== undefined && str === target) : op === '!=' ? str !== target : (val !== undefined && str.includes(target));
      if (hit) matched.push(rec);
    }
    if (mode === 'Count matches') return 'Matched ' + matched.length + ' of ' + lines.length + ' records.';
    if (mode === 'Output matching JSON array') return assertOutput(JSON.stringify(matched, null, 2));
    return matched.length ? assertOutput(matched.map(r => JSON.stringify(r)).join('\n')) : 'No matching records.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "level=error\n---\n{\"id\":1,\"level\":\"info\",\"msg\":\"boot\"}\n{\"id\":2,\"level\":\"error\",\"msg\":\"disk full\"}\n{\"id\":3,\"level\":\"error\",\"msg\":\"timeout\"}",
      modes: ["Output matching NDJSON","Output matching JSON array","Count matches"],
      code: true,
      placeholder: "Line 1: path=value (or !=, ~), Line 2: ---, Lines below: NDJSON…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
