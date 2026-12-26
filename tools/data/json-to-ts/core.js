(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["json-to-ts"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const BLOCKED = new Set(['__proto__', 'constructor', 'prototype']);
  function pascal(s) {
    const clean = s.replace(/[^A-Za-z0-9]+/g, ' ').trim();
    if (!clean) return 'Item';
    const out = clean.split(/\s+/).map(w => w[0].toUpperCase() + w.slice(1)).join('');
    return /^[0-9]/.test(out) ? 'T' + out : out;
  }
  function run(input, mode = 'TypeScript interfaces') {
    assertInput(input);
    let data;
    try { data = JSON.parse(input); } catch { throw new Error('Invalid JSON.'); }
    const defs = [];
    const usedNames = new Set();
    const ro = mode === 'Readonly interfaces' ? 'readonly ' : '';
    const useType = mode === 'Type aliases';

    function uniqName(base) {
      let name = pascal(base), i = 2;
      while (usedNames.has(name)) name = pascal(base) + i++;
      usedNames.add(name);
      return name;
    }
    function infer(val, hint, depth) {
      if (depth > 32) throw new Error('JSON nesting exceeds the 32-level depth limit.');
      if (val === null) return 'null';
      if (typeof val !== 'object') return typeof val;
      if (Array.isArray(val)) {
        if (!val.length) return 'unknown[]';
        const types = [...new Set(val.map(v => infer(v, hint.replace(/s$/i, '') || 'Item', depth + 1)))];
        const inner = types.length === 1 ? types[0] : '(' + types.join(' | ') + ')';
        return inner + '[]';
      }
      const name = uniqName(hint);
      const props = [];
      for (const k of Object.keys(val)) {
        if (BLOCKED.has(k)) throw new Error('Unsafe key "' + k + '" is not permitted.');
        const propName = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
        props.push('  ' + ro + propName + ': ' + infer(val[k], k, depth + 1) + ';');
      }
      const body = props.length ? '{\n' + props.join('\n') + '\n}' : '{}';
      defs.push(useType ? 'export type ' + name + ' = ' + body + ';' : 'export interface ' + name + ' ' + body);
      return name;
    }

    const rootType = infer(data, 'Root', 0);
    if (!defs.length) return 'export type Root = ' + rootType + ';';
    if (Array.isArray(data)) defs.push('export type Root = ' + rootType + ';');
    return assertOutput(defs.reverse().join('\n\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "{\"id\":1,\"name\":\"MMT\",\"offline\":true,\"tags\":[\"local\",\"fast\"],\"meta\":{\"tier\":1}}",
      modes: ["TypeScript interfaces","Type aliases","Readonly interfaces"],
      code: true,
      placeholder: "Paste a JSON object or array to generate TypeScript types…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
