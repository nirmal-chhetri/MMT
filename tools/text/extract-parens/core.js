(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-parens"] = factory();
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

function extractPair(str, open, close) {
    const out = [];
    let depth = 0, start = -1;
    for (let i = 0; i < str.length; i++) {
      if (str[i] === open) {
        if (depth === 0) start = i + 1;
        depth++;
      } else if (str[i] === close && depth > 0) {
        depth--;
        if (depth === 0) out.push(str.slice(start, i));
      }
    }
    return out;
  }
  function run(input, mode = 'Parentheses (...)') {
    assertInput(input);
    if (mode === 'Strip (...) from text') {
      let out = '', depth = 0;
      for (const c of input) {
        if (c === '(') depth++;
        else if (c === ')' && depth > 0) depth--;
        else if (depth === 0) out += c;
      }
      return out.replace(/[ \t]{2,}/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
    }
    const [o, c] = mode.includes('[') ? ['[', ']'] : mode.includes('{') ? ['{', '}'] : ['(', ')'];
    const found = extractPair(input, o, c);
    return found.length ? found.join('\n') : 'No matching ' + o + '...' + c + ' groups found.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Alpha (first note) and Beta [tag-1] with {meta: (nested)} values.",
      modes: ["Parentheses (...)","Square brackets [...]","Curly braces {...}","Strip (...) from text"],
      code: true,
      placeholder: "Paste text containing parentheses or brackets…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
