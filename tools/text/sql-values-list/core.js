(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sql-values-list"] = factory();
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

function lit(v, allStr) {
    const t = v.trim();
    if (!allStr) {
      if (t === '' || /^null$/i.test(t)) return 'NULL';
      if (/^(?:true|false)$/i.test(t)) return t.toUpperCase();
      if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(t)) return t;
    }
    return "'" + t.replace(/'/g, "''") + "'";
  }
  function run(input, mode = 'VALUES tuples (auto types)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    const allStr = mode.includes('all strings');
    const single = mode.startsWith('Single-column');
    const rows = lines.map(l => {
      const cells = single ? [l] : l.split(',');
      return '  (' + cells.map(c => lit(c, allStr)).join(', ') + ')';
    });
    return assertOutput('VALUES\n' + rows.join(',\n') + ';');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "1, Ada, active\n2, O'Brien, pending\n3, Lin, null",
      modes: ["VALUES tuples (auto types)","VALUES tuples (all strings)","Single-column tuples"],
      code: true,
      placeholder: "Paste comma-separated rows (or 1 value per line)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
