(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["longest-shortest-line"] = factory();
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
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Longest & shortest report') {
    assertInput(input);
    const entries = input.replace(/\r\n?/g, '\n').split('\n').map((l, i) => ({ ln: i + 1, text: l, len: Array.from(l).length })).filter(x => x.len > 0);
    if (!entries.length) return 'No non-empty lines found.';
    let longest = entries[0], shortest = entries[0];
    for (const e of entries) {
      if (e.len > longest.len) longest = e;
      if (e.len < shortest.len) shortest = e;
    }
    if (mode === 'Longest line only') return longest.text;
    if (mode === 'Shortest line only') return shortest.text;
    return [
      'Longest  (L' + longest.ln + ', ' + longest.len + ' chars): ' + longest.text,
      'Shortest (L' + shortest.ln + ', ' + shortest.len + ' chars): ' + shortest.text
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Alpha\nA much longer line of text right here\nHi\nMiddle line",
      modes: ["Longest & shortest report","Longest line only","Shortest line only"],
      code: true,
      placeholder: "Paste multi-line text…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
