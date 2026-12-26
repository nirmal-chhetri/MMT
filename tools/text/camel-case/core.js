(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["camel-case"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

function toCamel(s) {
    const ws = s
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toLowerCase());
    if (!ws.length) return '';
    return ws[0] + ws.slice(1).map(w => w[0].toUpperCase() + w.slice(1)).join('');
  }
  function run(input, mode = 'camelCase (per line)') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const norm = input.replace(/\r\n?/g, '\n');
    if (mode === 'camelCase (single identifier)') return toCamel(norm);
    return norm.split('\n').map(toCamel).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "user_account_id\nmax-retry-count\nHTTP Response Body",
      modes: ["camelCase (per line)","camelCase (single identifier)"],
      code: true,
      placeholder: "Paste identifiers or phrases to convert to camelCase…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
