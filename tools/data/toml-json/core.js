(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['toml-json'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_DEPTH = 32;
  const MAX_OUTPUT_CHARS = 1000000;
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
  }

  function safeKey(k) {
    if (BLOCKED.has(k)) throw new Error(`Unsafe key "${k}" is not permitted.`);
    return k;
  }

  function setProp(obj, k, v) {
    Object.defineProperty(obj, safeKey(k), { value: v, enumerable: true, writable: true, configurable: true });
  }

  function stripComment(line) {
    let q = null;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (q === '"' && c === '\\') { i++; continue; }
        if (c === q) q = null;
      } else if (c === '"' || c === "'") {
        q = c;
      } else if (c === '#') {
        return line.slice(0, i);
      }
    }
    return line;
  }

  function splitDotted(raw, ln) {
    const parts = [];
    let i = 0, n = raw.length;
    while (i < n) {
      while (i < n && /\s/.test(raw[i])) i++;
      if (i >= n) break;
      let seg = '';
      if (raw[i] === '"' || raw[i] === "'") {
        const q = raw[i], st = i++;
        while (i < n && raw[i] !== q) { if (q === '"' && raw[i] === '\\') i++; i++; }
        if (i >= n) throw new Error(`Unterminated quoted key on line ${ln}.`);
        const tok = raw.slice(st, ++i);
        seg = q === '"' ? JSON.parse(tok) : tok.slice(1, -1);
      } else {
        const st = i;
        while (i < n && /[A-Za-z0-9_-]/.test(raw[i])) i++;
        seg = raw.slice(st, i);
      }
      if (!seg) throw new Error(`Invalid key segment on line ${ln}.`);
      safeKey(seg);
      parts.push(seg);
      while (i < n && /\s/.test(raw[i])) i++;
      if (i < n) {
        if (raw[i] !== '.') throw new Error(`Unexpected "${raw[i]}" in key on line ${ln}.`);
        i++;
      }
    }
    if (!parts.length) throw new Error(`Empty key on line ${ln}.`);
    if (parts.length > MAX_DEPTH) throw new Error(`TOML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
    return parts;
  }

  function splitList(inner, ln) {
    const parts = [];
    let st = 0, d = 0, q = null;
    for (let i = 0; i < inner.length; i++) {
      const c = inner[i];
      if (q) {
        if (q === '"' && c === '\\') { i++; continue; }
        if (c === q) q = null;
      } else if (c === '"' || c === "'") {
        q = c;
      } else if (c === '[' || c === '{') {
        d++;
      } else if (c === ']' || c === '}') {
        if (--d < 0) throw new Error(`Unexpected "${c}" on line ${ln}.`);
      } else if (c === ',' && d === 0) {
        parts.push(inner.slice(st, i).trim());
        st = i + 1;
      }
    }
    if (q || d !== 0) throw new Error(`Unclosed collection on line ${ln}.`);
    const tail = inner.slice(st).trim();
    if (tail) parts.push(tail);
    return parts;
  }

  function findEq(s) {
    let q = null, d = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (q) { if (q === '"' && c === '\\') { i++; continue; } if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (c === '[' || c === '{') d++;
      else if (c === ']' || c === '}') d--;
      else if (c === '=' && d === 0) return i;
    }
    return -1;
  }

  function parseVal(raw, depth, ln) {
    if (depth > MAX_DEPTH) throw new Error(`TOML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
    const v = raw.trim();
    if (!v) throw new Error(`Missing value on line ${ln}.`);
    if (v[0] === '"') {
      if (v[v.length - 1] !== '"' || v.length < 2) throw new Error(`Unterminated string on line ${ln}.`);
      try { return JSON.parse(v); } catch { throw new Error(`Invalid string escape on line ${ln}.`); }
    }
    if (v[0] === "'") {
      if (v[v.length - 1] !== "'" || v.length < 2) throw new Error(`Unterminated literal string on line ${ln}.`);
      return v.slice(1, -1);
    }
    if (v[0] === '[') {
      if (v[v.length - 1] !== ']') throw new Error(`Unclosed array on line ${ln}.`);
      const inner = v.slice(1, -1).trim();
      return inner ? splitList(inner, ln).map(x => parseVal(x, depth + 1, ln)) : [];
    }
    if (v[0] === '{') {
      if (v[v.length - 1] !== '}') throw new Error(`Unclosed inline table on line ${ln}.`);
      const obj = Object.create(null);
      const inner = v.slice(1, -1).trim();
      if (!inner) return obj;
      for (const entry of splitList(inner, ln)) {
        const eq = findEq(entry);
        if (eq === -1) throw new Error(`Expected "key = value" in inline table on line ${ln}.`);
        assignPath(obj, splitDotted(entry.slice(0, eq), ln), parseVal(entry.slice(eq + 1), depth + 1, ln), depth + 1, ln);
      }
      return obj;
    }
    if (v === 'true') return true;
    if (v === 'false') return false;
    const numStr = v.replace(/_/g, '');
    if (/^0x[0-9a-fA-F]+$/.test(numStr)) return parseInt(numStr.slice(2), 16);
    if (/^0o[0-7]+$/.test(numStr)) return parseInt(numStr.slice(2), 8);
    if (/^0b[01]+$/.test(numStr)) return parseInt(numStr.slice(2), 2);
    if (/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(numStr)) {
      const n = Number(numStr);
      if (Number.isFinite(n)) return Object.is(n, -0) ? 0 : n;
    }
    if (/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(v)) {
      return v;
    }
    throw new Error(`Invalid TOML value "${v}" on line ${ln}.`);
  }

  function assignPath(target, segs, value, baseDepth, ln) {
    if (baseDepth + segs.length > MAX_DEPTH) throw new Error(`TOML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
    let cur = target;
    for (let i = 0; i < segs.length - 1; i++) {
      const k = safeKey(segs[i]);
      if (!Object.prototype.hasOwnProperty.call(cur, k)) {
        setProp(cur, k, Object.create(null));
      } else if (typeof cur[k] !== 'object' || cur[k] === null || Array.isArray(cur[k])) {
        throw new Error(`Key "${k}" conflicts with existing non-table value on line ${ln}.`);
      }
      cur = cur[k];
    }
    setProp(cur, segs[segs.length - 1], value);
  }

  function tomlToJson(input) {
    assertInput(input);
    const rawLines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
    const root = Object.create(null);
    let current = root;
    let curDepth = 0;

    for (let i = 0; i < rawLines.length; i++) {
      let line = stripComment(rawLines[i]).trim();
      const ln = i + 1;
      if (!line) continue;

      if (line.startsWith('[[')) {
        if (!line.endsWith(']]')) throw new Error(`Unclosed array-of-tables header on line ${ln}.`);
        const segs = splitDotted(line.slice(2, -2), ln);
        let cur = root;
        for (let s = 0; s < segs.length - 1; s++) {
          const k = safeKey(segs[s]);
          if (!Object.prototype.hasOwnProperty.call(cur, k)) setProp(cur, k, Object.create(null));
          cur = Array.isArray(cur[k]) ? cur[k][cur[k].length - 1] : cur[k];
        }
        const last = safeKey(segs[segs.length - 1]);
        if (!Object.prototype.hasOwnProperty.call(cur, last)) setProp(cur, last, []);
        if (!Array.isArray(cur[last])) throw new Error(`Key "${last}" is not an array of tables (line ${ln}).`);
        const item = Object.create(null);
        cur[last].push(item);
        current = item;
        curDepth = segs.length;
        continue;
      }

      if (line.startsWith('[')) {
        if (!line.endsWith(']')) throw new Error(`Unclosed table header on line ${ln}.`);
        const segs = splitDotted(line.slice(1, -1), ln);
        let cur = root;
        for (const k of segs) {
          safeKey(k);
          if (!Object.prototype.hasOwnProperty.call(cur, k)) setProp(cur, k, Object.create(null));
          cur = Array.isArray(cur[k]) ? cur[k][cur[k].length - 1] : cur[k];
          if (!cur || typeof cur !== 'object') throw new Error(`Cannot reopen "${k}" as table on line ${ln}.`);
        }
        current = cur;
        curDepth = segs.length;
        continue;
      }

      // Join multiline [...] array assignments cleanly
      const eq = findEq(line);
      if (eq === -1) throw new Error(`Expected "key = value" on line ${ln}.`);
      let rhs = line.slice(eq + 1).trim();
      if (rhs.startsWith('[')) {
        let open = 0, q = null;
        const countBrackets = str => {
          for (let j = 0; j < str.length; j++) {
            const c = str[j];
            if (q) { if (q === '"' && c === '\\') { j++; continue; } if (c === q) q = null; }
            else if (c === '"' || c === "'") q = c;
            else if (c === '[') open++;
            else if (c === ']') open--;
          }
        };
        countBrackets(rhs);
        while (open > 0 && i + 1 < rawLines.length) {
          const nextLine = stripComment(rawLines[++i]).trim();
          if (nextLine) { rhs += ' ' + nextLine; countBrackets(nextLine); }
        }
      }

      const segs = splitDotted(line.slice(0, eq), ln);
      const val = parseVal(rhs, curDepth + 1, ln);
      assignPath(current, segs, val, curDepth, ln);
    }

    const out = JSON.stringify(root, null, 2);
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  function fmtKey(k) {
    safeKey(k);
    return /^[A-Za-z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
  }

  function fmtScalar(v, depth) {
    if (depth > MAX_DEPTH) throw new Error(`JSON nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
    if (v === null) throw new Error('TOML does not support null values.');
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    if (typeof v === 'string') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(x => fmtScalar(x, depth + 1)).join(', ') + ']';
    return '{ ' + Object.keys(v).map(k => `${fmtKey(k)} = ${fmtScalar(v[k], depth + 1)}`).join(', ') + ' }';
  }

  function jsonToToml(input) {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON. Provide a JSON object.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('TOML root must be a JSON object.');
    }
    const blocks = [];
    function emitTable(obj, prefix, depth) {
      if (depth > MAX_DEPTH) throw new Error(`JSON nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
      const scalars = [];
      const subTables = [];
      for (const k of Object.keys(obj)) {
        safeKey(k);
        const v = obj[k];
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          subTables.push([k, v]);
        } else if (Array.isArray(v) && v.length && v.every(x => x && typeof x === 'object' && !Array.isArray(x))) {
          subTables.push([k, v, true]);
        } else {
          scalars.push(`${fmtKey(k)} = ${fmtScalar(v, depth + 1)}`);
        }
      }
      if (prefix && (scalars.length || !subTables.length)) {
        blocks.push(`[${prefix}]\n${scalars.join('\n')}`.trim());
      } else if (!prefix && scalars.length) {
        blocks.push(scalars.join('\n'));
      }
      for (const [k, v, isArr] of subTables) {
        const nextPrefix = prefix ? `${prefix}.${fmtKey(k)}` : fmtKey(k);
        if (isArr) {
          for (const item of v) {
            const lines = Object.keys(item).map(sk => `${fmtKey(sk)} = ${fmtScalar(item[sk], depth + 2)}`);
            blocks.push(`[[${nextPrefix}]]\n${lines.join('\n')}`.trim());
          }
        } else {
          emitTable(v, nextPrefix, depth + 1);
        }
      }
    }
    emitTable(data, '', 0);
    const out = blocks.join('\n\n');
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  function convertTomlJson(input, mode = 'TOML to JSON') {
    return mode === 'JSON to TOML' ? jsonToToml(input) : tomlToJson(input);
  }

  return {
    MAX_INPUT_BYTES, MAX_DEPTH, tomlToJson, jsonToToml, convertTomlJson,
    panelConfig: {
      sample: '# Package config\nname = "mmt"\nversion = "1.0.0"\noffline = true\ntags = ["local", "fast"]\n\n[server]\nhost = "127.0.0.1"\nport = 8788\n\n[[tools]]\nid = "json"\ntier = 0',
      modes: ['TOML to JSON', 'JSON to TOML'],
      code: true,
      placeholder: 'Paste TOML or a JSON object…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertTomlJson
    }
  };
}));
