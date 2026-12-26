(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['yaml-json'] = factory();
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

  function setSafe(obj, k, v) {
    Object.defineProperty(obj, safeKey(k), { value: v, enumerable: true, writable: true, configurable: true });
  }

  function scanUnquoted(str, fn) {
    let q = null;
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (q) {
        if (q === '"' && c === '\\') { i++; continue; }
        if (q === "'" && c === "'" && str[i + 1] === "'") { i++; continue; }
        if (c === q) q = null;
      } else if (c === '"' || c === "'") {
        q = c;
      } else if (fn(c, i) === false) {
        return { stopped: i, quote: q };
      }
    }
    return { stopped: -1, quote: q };
  }

  function stripComment(line) {
    const r = scanUnquoted(line, (c, i) => !(c === '#' && (i === 0 || /\s/.test(line[i - 1]))));
    return r.stopped === -1 ? line : line.slice(0, r.stopped);
  }

  function parseQuoted(raw, ln) {
    const q = raw[0];
    if (raw.length < 2 || raw[raw.length - 1] !== q) throw new Error(`Unterminated string on line ${ln}.`);
    if (q === "'") return raw.slice(1, -1).replace(/''/g, "'");
    try { return JSON.parse(raw); } catch { throw new Error(`Invalid escape in string on line ${ln}.`); }
  }

  function findColon(s) {
    let d = 0;
    const r = scanUnquoted(s, (c, i) => {
      if (c === '[' || c === '{') d++;
      else if (c === ']' || c === '}') d--;
      else if (c === ':' && d === 0 && (i + 1 === s.length || /\s/.test(s[i + 1]))) return false;
    });
    return r.stopped;
  }

  function splitFlow(inner, ln) {
    const parts = [];
    let start = 0, d = 0;
    const r = scanUnquoted(inner, (c, i) => {
      if (c === '[' || c === '{') d++;
      else if (c === ']' || c === '}') { if (--d < 0) throw new Error(`Unexpected "${c}" on line ${ln}.`); }
      else if (c === ',' && d === 0) { parts.push(inner.slice(start, i).trim()); start = i + 1; }
    });
    if (r.quote || d !== 0) throw new Error(`Unclosed flow collection on line ${ln}.`);
    const tail = inner.slice(start).trim();
    if (tail) parts.push(tail);
    return parts;
  }

  function parseKey(raw, ln) {
    const k = raw.trim();
    if (!k) throw new Error(`Empty mapping key on line ${ln}.`);
    return k[0] === '"' || k[0] === "'" ? parseQuoted(k, ln) : k;
  }

  function parseScalar(raw, depth, ln) {
    const v = raw.trim();
    if (!v) return null;
    if (v[0] === '&' || v[0] === '*') throw new Error(`YAML anchors and aliases are not supported (line ${ln}).`);
    if (v[0] === '"' || v[0] === "'") return parseQuoted(v, ln);
    if (v[0] === '[' || v[0] === '{') {
      if (depth + 1 > MAX_DEPTH) throw new Error(`YAML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
      const close = v[0] === '[' ? ']' : '}';
      if (v[v.length - 1] !== close) throw new Error(`Unclosed "${v[0]}" on line ${ln}.`);
      const inner = v.slice(1, -1).trim();
      if (v[0] === '[') return inner ? splitFlow(inner, ln).map(p => parseScalar(p, depth + 1, ln)) : [];
      const obj = Object.create(null);
      if (!inner) return obj;
      for (const entry of splitFlow(inner, ln)) {
        const c = findColon(entry);
        if (c === -1) throw new Error(`Expected "key: value" on line ${ln}.`);
        setSafe(obj, String(parseKey(entry.slice(0, c), ln)), parseScalar(entry.slice(c + 1), depth + 1, ln));
      }
      return obj;
    }
    if (/^(?:null|~)$/i.test(v)) return null;
    if (/^true$/i.test(v)) return true;
    if (/^false$/i.test(v)) return false;
    if (/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(v)) {
      const n = Number(v);
      if (Number.isFinite(n)) return Object.is(n, -0) ? 0 : n;
    }
    if (/^0x[0-9a-fA-F]+$/.test(v)) return parseInt(v.slice(2), 16);
    if (/^0o[0-7]+$/.test(v)) return parseInt(v.slice(2), 8);
    return v;
  }

  function parseYaml(text) {
    assertInput(text);
    const rawLines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
    const lines = [];
    for (let i = 0; i < rawLines.length; i++) {
      const raw = rawLines[i];
      if (/^ *\t/.test(raw)) throw new Error(`Use spaces instead of tabs for indentation on line ${i + 1}.`);
      const clean = stripComment(raw).replace(/[ \t]+$/, '');
      const trimmed = clean.trim();
      if (!trimmed || trimmed === '---' || trimmed === '...') continue;
      lines.push({ indent: clean.length - clean.trimStart().length, text: trimmed, ln: i + 1 });
    }
    if (!lines.length) return null;

    let pos = 0;

    function readBlock(parentIndent, style) {
      const mode = style[0], chomp = style[1] || '', col = [];
      let bInd = -1;
      for (let r = lines[pos - 1].ln; r < rawLines.length; r++) {
        const line = rawLines[r];
        if (!line.trim()) { col.push(''); continue; }
        const ind = line.length - line.trimStart().length;
        if (bInd === -1) { if (ind <= parentIndent) break; bInd = ind; }
        if (ind < bInd) break;
        col.push(line.slice(bInd));
      }
      while (pos < lines.length && lines[pos].indent > parentIndent) pos++;
      let trail = 0;
      while (col.length && col[col.length - 1] === '') { col.pop(); trail++; }
      let out = mode === '|' ? col.join('\n') : col.reduce((a, b, idx) => idx === 0 ? b : (b === '' || col[idx - 1] === '' ? a + '\n' + b : a + ' ' + b), '');
      if (chomp === '+') out += '\n'.repeat(trail + (col.length ? 1 : 0));
      else if (chomp !== '-' && col.length) out += '\n';
      return out;
    }

    function parseVal(valStr, parentIndent, depth, ln, allowSameSeq) {
      if (!valStr) {
        if (pos < lines.length && lines[pos].indent > parentIndent) return parseNode(lines[pos].indent, depth + 1);
        if (allowSameSeq && pos < lines.length && lines[pos].indent === parentIndent && (lines[pos].text === '-' || lines[pos].text.startsWith('- '))) {
          return parseSeq(parentIndent, depth + 1);
        }
        return null;
      }
      if (/^[|>][+-]?$/.test(valStr)) return readBlock(parentIndent, valStr);
      return parseScalar(valStr, depth + 1, ln);
    }

    function parseNode(minIndent, depth) {
      if (depth > MAX_DEPTH) throw new Error(`YAML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
      if (pos >= lines.length || lines[pos].indent < minIndent) return null;
      const cur = lines[pos];
      if (cur.text === '-' || cur.text.startsWith('- ')) return parseSeq(cur.indent, depth);
      if (findColon(cur.text) !== -1) return parseMap(cur.indent, depth);
      pos++;
      return parseScalar(cur.text, depth, cur.ln);
    }

    function parseSeq(seqIndent, depth) {
      if (depth > MAX_DEPTH) throw new Error(`YAML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
      const arr = [];
      while (pos < lines.length) {
        const cur = lines[pos];
        if (cur.indent < seqIndent) break;
        if (cur.indent > seqIndent) throw new Error(`Unexpected indentation on line ${cur.ln}.`);
        if (cur.text !== '-' && !cur.text.startsWith('- ')) break;
        const rest = cur.text.slice(1).trim();
        pos++;
        if (!rest || /^[|>][+-]?$/.test(rest)) {
          arr.push(parseVal(rest, seqIndent, depth, cur.ln, false));
          continue;
        }
        const c = findColon(rest);
        if (c !== -1 && rest[0] !== '{' && rest[0] !== '[') {
          const itemIndent = seqIndent + 2;
          const obj = Object.create(null);
          setSafe(obj, parseKey(rest.slice(0, c), cur.ln), parseVal(rest.slice(c + 1).trim(), itemIndent, depth + 1, cur.ln, false));
          arr.push(pos < lines.length && lines[pos].indent >= itemIndent ? parseMap(lines[pos].indent, depth + 1, obj) : obj);
        } else {
          arr.push(parseScalar(rest, depth + 1, cur.ln));
        }
      }
      return arr;
    }

    function parseMap(mapIndent, depth, target) {
      if (depth > MAX_DEPTH) throw new Error(`YAML nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
      const obj = target || Object.create(null);
      while (pos < lines.length) {
        const cur = lines[pos];
        if (cur.indent < mapIndent) break;
        if (cur.indent > mapIndent) throw new Error(`Unexpected indentation on line ${cur.ln}.`);
        if (cur.text === '-' || cur.text.startsWith('- ')) break;
        const c = findColon(cur.text);
        if (c === -1) throw new Error(`Expected "key: value" on line ${cur.ln}.`);
        const k = parseKey(cur.text.slice(0, c), cur.ln);
        const valStr = cur.text.slice(c + 1).trim();
        pos++;
        setSafe(obj, k, parseVal(valStr, mapIndent, depth, cur.ln, true));
      }
      return obj;
    }

    const res = parseNode(lines[0].indent, 0);
    if (pos < lines.length) throw new Error(`Unexpected content on line ${lines[pos].ln}.`);
    return res;
  }

  function yamlToJson(input) {
    const out = JSON.stringify(parseYaml(input), null, 2);
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  function needsQuotes(s) {
    return s === '' || /^\s|\s$/.test(s)
      || /^(?:null|~|true|false|yes|no|on|off)$/i.test(s)
      || /^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/.test(s)
      || /^0[xo][0-9a-fA-F]+$/.test(s)
      || /[:#\[\]{},&*!|>'"%@`\n\r\t]/.test(s) || /^[-?]/.test(s);
  }

  function isNonEmptyObj(v) {
    return v !== null && typeof v === 'object' && (Array.isArray(v) ? v.length > 0 : Object.keys(v).length > 0);
  }

  function emitYaml(val, ind, depth, budget) {
    if (depth > MAX_DEPTH) throw new Error(`JSON nesting exceeds the ${MAX_DEPTH}-level depth limit.`);
    const pad = ' '.repeat(ind);
    if (val === null || typeof val !== 'object') {
      const s = val === null ? 'null' : typeof val === 'string' ? (needsQuotes(val) ? JSON.stringify(val) : val) : String(val);
      if ((budget.len += s.length) > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
      return s;
    }
    if (Array.isArray(val)) {
      if (!val.length) return '[]';
      return val.map(item => isNonEmptyObj(item)
        ? `${pad}- ${emitYaml(item, ind + 2, depth + 1, budget).slice(ind + 2)}`
        : `${pad}- ${emitYaml(item, ind + 2, depth + 1, budget)}`
      ).join('\n');
    }
    const keys = Object.keys(val);
    if (!keys.length) return '{}';
    return keys.map(k => {
      safeKey(k);
      const fk = needsQuotes(k) || /\s/.test(k) ? JSON.stringify(k) : k;
      const v = val[k];
      return isNonEmptyObj(v)
        ? `${pad}${fk}:\n${emitYaml(v, ind + 2, depth + 1, budget)}`
        : `${pad}${fk}: ${emitYaml(v, ind + 2, depth + 1, budget)}`;
    }).join('\n');
  }

  function jsonToYaml(input) {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON. Check quotes, brackets, and commas.'); }
    const out = emitYaml(data, 0, 0, { len: 0 });
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  function convertYamlJson(input, mode = 'YAML to JSON') {
    return mode === 'JSON to YAML' ? jsonToYaml(input) : yamlToJson(input);
  }

  return {
    MAX_INPUT_BYTES, MAX_DEPTH, MAX_OUTPUT_CHARS, parseYaml, yamlToJson, jsonToYaml, convertYamlJson,
    panelConfig: {
      sample: '# App config\napp: MMT\nlocal: true\nport: 8788\nfeatures:\n  - offline\n  - zero-network\nmeta:\n  tier: 0\n  note: "Safe & fast"',
      modes: ['YAML to JSON', 'JSON to YAML'],
      code: true,
      placeholder: 'Paste YAML or JSON here…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertYamlJson
    }
  };
}));
