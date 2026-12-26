(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["palindrome-check"] = factory();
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

function isPal(str, strict) {
    const clean = strict ? str : str.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const arr = Array.from(clean);
    if (!arr.length) return { ok: false, clean: '' };
    const rev = arr.slice().reverse().join('');
    return { ok: clean === rev, clean, rev };
  }
  function run(input, mode = 'Ignore spaces & punctuation') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n').trim();
    if (!norm) return 'Enter text to check.';
    if (mode === 'Check each line') {
      return norm.split('\n').filter(l => l.trim()).map(l => {
        const r = isPal(l, false);
        return (r.ok ? '[PALINDROME] ' : '[NOT PALINDROME] ') + l.trim();
      }).join('\n');
    }
    const r = isPal(norm, mode === 'Strict exact match');
    return [
      'Result:     ' + (r.ok ? 'Yes — palindrome' : 'No — not a palindrome'),
      'Normalized: ' + r.clean,
      'Reversed:   ' + r.rev
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "A man, a plan, a canal: Panama!\nracecar\nhello world",
      modes: ["Ignore spaces & punctuation","Strict exact match","Check each line"],
      code: true,
      placeholder: "Enter a phrase or one candidate per line…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
