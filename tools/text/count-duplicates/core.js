(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["count-duplicates"] = factory();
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

function run(input, mode = 'Most frequent first (uniq -c)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(l => l.trim()).filter(Boolean);
    const map = new Map();
    for (const l of lines) map.set(l, (map.get(l) || 0) + 1);
    let rows = [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (mode.startsWith('Duplicates only')) rows = rows.filter(([, c]) => c > 1);
    if (!rows.length) return 'No matching lines.';
    if (mode.startsWith('CSV')) {
      const esc = s => /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      return ['count,line', ...rows.map(([l, c]) => c + ',' + esc(l))].join('\n');
    }
    return rows.map(([l, c]) => String(c).padStart(5) + '  ' + l).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "200 OK\n404 Not Found\n200 OK\n500 Error\n200 OK\n404 Not Found",
      modes: ["Most frequent first (uniq -c)","Duplicates only (count > 1)","CSV (count,line)"],
      code: true,
      placeholder: "Paste log lines or list items to count occurrences…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
