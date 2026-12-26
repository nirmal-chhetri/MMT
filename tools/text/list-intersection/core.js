(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["list-intersection"] = factory();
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

function run(input, mode = 'Case-insensitive') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = /\n---+\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const cs = mode === 'Case-sensitive';
    const key = s => cs ? s : s.toLowerCase();
    const bSet = new Set(norm.slice(sep.index + sep[0].length).split('\n').map(s => s.trim()).filter(Boolean).map(key));
    const seen = new Set(), out = [];
    for (const item of norm.slice(0, sep.index).split('\n').map(s => s.trim()).filter(Boolean)) {
      const k = key(item);
      if (bSet.has(k) && !seen.has(k)) { seen.add(k); out.push(item); }
    }
    if (mode === 'Sorted A–Z') out.sort((a, b) => a.localeCompare(b));
    return out.length ? out.join('\n') : 'No common items.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "alpha\nbeta\ngamma\ndelta\n---\nbeta\ndelta\nepsilon",
      modes: ["Case-insensitive","Case-sensitive","Sorted A–Z"],
      code: true,
      placeholder: "Paste List A, then \"---\", then List B…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
