(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["camel-snake-case"] = factory();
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

function splitWords(str) {
    return str
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean)
      .map(w => w.toLowerCase());
  }
  function fmt(words, mode) {
    if (!words.length) return '';
    const cap = w => w[0].toUpperCase() + w.slice(1);
    if (mode === 'PascalCase') return words.map(cap).join('');
    if (mode === 'snake_case') return words.join('_');
    if (mode === 'SCREAMING_SNAKE_CASE') return words.join('_').toUpperCase();
    if (mode === 'kebab-case') return words.join('-');
    if (mode === 'dot.case') return words.join('.');
    return words[0] + words.slice(1).map(cap).join('');
  }
  function run(input, mode = 'camelCase') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    if (mode === 'All formats') {
      const words = splitWords(lines[0] || '');
      return ['camelCase', 'PascalCase', 'snake_case', 'SCREAMING_SNAKE_CASE', 'kebab-case', 'dot.case']
        .map(m => m.padEnd(22) + fmt(words, m)).join('\n');
    }
    return lines.map(l => fmt(splitWords(l), mode)).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "userAccountID\nhttp_response_code\nMax-Retry-Count",
      modes: ["camelCase","PascalCase","snake_case","SCREAMING_SNAKE_CASE","kebab-case","dot.case","All formats"],
      code: true,
      placeholder: "Paste identifiers (one per line)…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
