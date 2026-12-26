(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["diff-words"] = factory();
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

const MAX_WORDS = 2500;
  function run(input, mode = 'Inline diff ([-del-] {+add+})') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = /\n---+\n/.exec(norm);
    if (!sep) throw new Error('Separate original and modified text with a line containing "---".');
    const a = norm.slice(0, sep.index).trim().split(/\s+/).filter(Boolean);
    const b = norm.slice(sep.index + sep[0].length).trim().split(/\s+/).filter(Boolean);
    if (a.length > MAX_WORDS || b.length > MAX_WORDS) {
      throw new Error('Use at most 2,500 words per side for word-level diff.');
    }
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const parts = [], added = [], removed = [];
    let i = 0, j = 0, same = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) { parts.push(a[i]); same++; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { parts.push('[-' + a[i] + '-]'); removed.push(a[i]); i++; }
      else { parts.push('{+' + b[j] + '+}'); added.push(b[j]); j++; }
    }
    while (i < m) { parts.push('[-' + a[i] + '-]'); removed.push(a[i]); i++; }
    while (j < n) { parts.push('{+' + b[j] + '+}'); added.push(b[j]); j++; }
    if (mode === 'Changes summary') {
      return [
        'Added:     ' + added.length + (added.length ? ' (' + added.join(', ') + ')' : ''),
        'Removed:   ' + removed.length + (removed.length ? ' (' + removed.join(', ') + ')' : ''),
        'Unchanged: ' + same
      ].join('\n');
    }
    return assertOutput('+' + added.length + ' added · -' + removed.length + ' removed · ' + same + ' unchanged\n\n' + parts.join(' '));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "The quick brown fox jumps over the lazy dog.\n---\nThe fast brown fox leaps over the sleepy dog!",
      modes: ["Inline diff ([-del-] {+add+})","Changes summary"],
      code: true,
      placeholder: "Paste original text, then a line with \"---\", then modified text…",
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
