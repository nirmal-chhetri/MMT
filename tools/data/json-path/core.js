(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['json-path'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_DEPTH = 32;
  const MAX_NODES = 20000;
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
  }

  function parseJsonSafe(raw) {
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error('Invalid JSON. Check quotes, brackets, and commas.');
    }
  }

  function fmtKey(base, k) {
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? `${base}.${k}` : `${base}[${JSON.stringify(k)}]`;
  }

  function walkJson(val, path, depth, state, onLeaf, onPath) {
    if (depth > MAX_DEPTH) throw new Error(`JSON nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
    if (++state.nodes > MAX_NODES) throw new Error(`JSON exceeds the ${MAX_NODES.toLocaleString()}-node traversal limit.`);
    onPath(path, val);
    if (val === null || typeof val !== 'object') {
      onLeaf(path, val);
      return;
    }
    if (Array.isArray(val)) {
      if (!val.length) onLeaf(path, []);
      for (let i = 0; i < val.length; i++) {
        walkJson(val[i], `${path}[${i}]`, depth + 1, state, onLeaf, onPath);
      }
      return;
    }
    const keys = Object.keys(val);
    if (!keys.length) onLeaf(path, {});
    for (const k of keys) {
      if (BLOCKED.has(k)) throw new Error(`Unsafe key "${k}" is not permitted.`);
      state.keys.add(k);
      walkJson(val[k], fmtKey(path, k), depth + 1, state, onLeaf, onPath);
    }
  }

  function parsePathExpr(expr) {
    const s = expr.trim();
    if (!s || s[0] !== '$') throw new Error('JSONPath must start with "$" (e.g. $.items[0].name).');
    const tokens = [];
    let i = 1;
    while (i < s.length) {
      if (s[i] === '.') {
        i++;
        if (s[i] === '*') { tokens.push({ type: 'wild' }); i++; continue; }
        const st = i;
        while (i < s.length && s[i] !== '.' && s[i] !== '[') i++;
        const k = s.slice(st, i);
        if (!k) throw new Error(`Empty property name at offset ${st}.`);
        if (BLOCKED.has(k)) throw new Error(`Unsafe path segment "${k}" is not permitted.`);
        tokens.push({ type: 'key', key: k });
      } else if (s[i] === '[') {
        const end = s.indexOf(']', i + 1);
        if (end === -1) throw new Error(`Unclosed "[" at offset ${i}.`);
        const inner = s.slice(i + 1, end).trim();
        if (inner === '*') {
          tokens.push({ type: 'wild' });
        } else if (/^\d+$/.test(inner)) {
          tokens.push({ type: 'idx', idx: Number(inner) });
        } else if ((inner[0] === '"' && inner.endsWith('"')) || (inner[0] === "'" && inner.endsWith("'"))) {
          const k = inner[0] === '"' ? JSON.parse(inner) : inner.slice(1, -1).replace(/\\'/g, "'");
          if (BLOCKED.has(k)) throw new Error(`Unsafe path segment "${k}" is not permitted.`);
          tokens.push({ type: 'key', key: k });
        } else {
          throw new Error(`Invalid bracket segment "[${inner}]". Use index, "*", or quoted key.`);
        }
        i = end + 1;
      } else {
        throw new Error(`Unexpected character "${s[i]}" in JSONPath at offset ${i}.`);
      }
    }
    return tokens;
  }

  function queryPath(data, expr) {
    const tokens = parsePathExpr(expr);
    let cur = [data];
    let hasWild = false;
    for (const tok of tokens) {
      const next = [];
      if (tok.type === 'wild') hasWild = true;
      for (const node of cur) {
        if (node === null || typeof node !== 'object') continue;
        if (tok.type === 'wild') {
          if (Array.isArray(node)) next.push(...node);
          else for (const k of Object.keys(node)) if (!BLOCKED.has(k)) next.push(node[k]);
        } else if (tok.type === 'idx') {
          if (Array.isArray(node) && tok.idx < node.length) next.push(node[tok.idx]);
        } else if (!Array.isArray(node) && Object.prototype.hasOwnProperty.call(node, tok.key)) {
          next.push(node[tok.key]);
        }
        if (next.length > MAX_NODES) throw new Error('Query matched too many nodes.');
      }
      cur = next;
    }
    if (!cur.length) return 'No match found for ' + expr.trim();
    return JSON.stringify(hasWild ? cur : cur[0], null, 2);
  }

  function processJsonPath(input, mode = 'Extract all paths') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    if (!norm) return '';

    if (mode === 'Query path (path\\n---\\njson)') {
      const sep = norm.indexOf('\n---\n');
      if (sep === -1) throw new Error('Enter a JSONPath on line 1, then "---" on its own line, then JSON below.');
      const expr = norm.slice(0, sep).trim();
      const data = parseJsonSafe(norm.slice(sep + 5));
      return queryPath(data, expr);
    }

    const data = parseJsonSafe(norm);
    const state = { nodes: 0, keys: new Set() };
    const paths = [];
    const flat = Object.create(null);

    walkJson(
      data,
      '$',
      0,
      state,
      (p, v) => { Object.defineProperty(flat, p, { value: v, enumerable: true, writable: true, configurable: true }); },
      p => { paths.push(p); }
    );

    if (mode === 'Extract unique keys') {
      const list = [...state.keys];
      return list.length ? list.join('\n') : 'No object keys found.';
    }
    if (mode === 'Flatten to dot paths') {
      return JSON.stringify(flat, null, 2);
    }
    return paths.join('\n');
  }

  return {
    MAX_INPUT_BYTES, MAX_DEPTH, parsePathExpr, queryPath, processJsonPath,
    panelConfig: {
      sample: '{"app":"MMT","version":3,"tools":[{"id":"json","tier":0},{"id":"json-path","tier":1}]}',
      modes: ['Extract all paths', 'Extract unique keys', 'Flatten to dot paths', 'Query path (path\\n---\\njson)'],
      code: true,
      placeholder: 'Paste JSON (or for Query mode: $.tools[*].id, then ---, then JSON)…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: processJsonPath
    }
  };
}));
