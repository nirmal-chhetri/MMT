(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["interleave-lines"] = factory();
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

function run(input, mode = 'Alternate lines (A1, B1, A2, B2)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = /\n---+\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const a = norm.slice(0, sep.index).split('\n');
    const b = norm.slice(sep.index + sep[0].length).split('\n');
    const len = Math.max(a.length, b.length);
    const out = [];
    for (let i = 0; i < len; i++) {
      const x = a[i] ?? '', y = b[i] ?? '';
      if (mode.startsWith('Alternate')) {
        if (i < a.length) out.push(x);
        if (i < b.length) out.push(y);
      } else {
        const delim = mode.includes('tab') ? '\t' : mode.includes('comma') ? ',' : ': ';
        out.push(x + delim + y);
      }
    }
    return assertOutput(out.join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Name\nRole\nCity\n---\nAda\nEngineer\nLondon",
      modes: ["Alternate lines (A1, B1, A2, B2)","Pair with \": \" (A1: B1)","Pair with tab (TSV)","Pair with comma (CSV)"],
      code: true,
      placeholder: "Paste list A, then a line with \"---\", then list B…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
