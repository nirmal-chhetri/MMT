(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['ini-json'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
  }

  function assertSafe(k) {
    if (BLOCKED.has(k)) throw new Error(`Unsafe key "${k}" is not permitted.`);
  }

  function setProp(obj, k, v) {
    assertSafe(k);
    Object.defineProperty(obj, k, { value: v, enumerable: true, writable: true, configurable: true });
  }

  function parseValue(raw, ln) {
    const v = raw.trim();
    if (!v) return '';
    if (v[0] === '"') {
      let i = 1, closed = false;
      while (i < v.length) {
        if (v[i] === '\\') { i += 2; continue; }
        if (v[i] === '"') { closed = true; break; }
        i++;
      }
      if (!closed) throw new Error(`Unterminated double-quoted value on line ${ln}.`);
      try { return JSON.parse(v.slice(0, i + 1)); } catch { throw new Error(`Invalid escape on line ${ln}.`); }
    }
    if (v[0] === "'") {
      const end = v.indexOf("'", 1);
      if (end === -1) throw new Error(`Unterminated single-quoted value on line ${ln}.`);
      return v.slice(1, end);
    }
    // Strip unquoted trailing comment preceded by whitespace
    const stripped = v.replace(/\s+[#;].*$/, '').trim();
    if (/^(?:true|false)$/i.test(stripped)) return stripped.toLowerCase() === 'true';
    if (/^[+-]?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(stripped)) {
      const n = Number(stripped);
      if (Number.isFinite(n)) return Object.is(n, -0) ? 0 : n;
    }
    return stripped;
  }

  function iniToJson(input) {
    assertInput(input);
    const lines = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
    const root = Object.create(null);
    let current = root;

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx].trim();
      const ln = idx + 1;
      if (!line || line[0] === '#' || line[0] === ';') continue;

      if (line[0] === '[') {
        const end = line.indexOf(']');
        if (end === -1) throw new Error(`Unclosed section header on line ${ln}.`);
        const secName = line.slice(1, end).trim();
        if (!secName) throw new Error(`Empty section name on line ${ln}.`);
        assertSafe(secName);
        if (!Object.prototype.hasOwnProperty.call(root, secName) || typeof root[secName] !== 'object' || root[secName] === null) {
          setProp(root, secName, Object.create(null));
        }
        current = root[secName];
        continue;
      }

      const body = line.replace(/^export\s+/, '');
      const eq = body.indexOf('=');
      if (eq === -1) throw new Error(`Expected "key = value" on line ${ln}.`);
      const key = body.slice(0, eq).trim();
      if (!key) throw new Error(`Empty key on line ${ln}.`);
      setProp(current, key, parseValue(body.slice(eq + 1), ln));
    }

    const out = JSON.stringify(root, null, 2);
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  function fmtVal(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    const s = String(v);
    return /[\s#;"'\n\r]/.test(s) ? JSON.stringify(s) : s;
  }

  function jsonToIni(input) {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON. Provide a JSON object.'); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('JSON root must be an object.');
    }
    const top = [];
    const sections = [];
    for (const key of Object.keys(data)) {
      assertSafe(key);
      const val = data[key];
      if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
        const secLines = [`[${key}]`];
        for (const sub of Object.keys(val)) {
          assertSafe(sub);
          const sv = val[sub];
          if (sv !== null && typeof sv === 'object') {
            throw new Error(`Nested object/array under "[${key}].${sub}" cannot be represented in flat INI.`);
          }
          secLines.push(`${sub}=${fmtVal(sv)}`);
        }
        sections.push(secLines.join('\n'));
      } else if (Array.isArray(val)) {
        top.push(`${key}=${JSON.stringify(val.join(','))}`);
      } else {
        top.push(`${key}=${fmtVal(val)}`);
      }
    }
    const out = [...(top.length ? [top.join('\n')] : []), ...sections].join('\n\n');
    if (out.length > MAX_OUTPUT_CHARS) throw new Error('Output exceeds the 1,000,000 character limit.');
    return out;
  }

  function convertIniJson(input, mode = 'INI / ENV to JSON') {
    return mode === 'JSON to INI / ENV' ? jsonToIni(input) : iniToJson(input);
  }

  return {
    MAX_INPUT_BYTES, iniToJson, jsonToIni, convertIniJson,
    panelConfig: {
      sample: '# Local config\nexport APP_NAME="MMT"\nDEBUG=false\n\n[server]\nhost = 127.0.0.1\nport = 8788 ; local only',
      modes: ['INI / ENV to JSON', 'JSON to INI / ENV'],
      code: true,
      placeholder: 'Paste .ini / .env settings or a JSON object…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertIniJson
    }
  };
}));
