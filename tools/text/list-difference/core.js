(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["list-difference"] = factory();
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

function run(input, mode = 'A minus B (in A, not B)') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = /\n---+\n/.exec(norm);
    if (!sep) throw new Error('Separate List A and List B with a line containing "---".');
    const listA = norm.slice(0, sep.index).split('\n').map(s => s.trim()).filter(Boolean);
    const listB = norm.slice(sep.index + sep[0].length).split('\n').map(s => s.trim()).filter(Boolean);
    const setA = new Set(listA.map(s => s.toLowerCase()));
    const setB = new Set(listB.map(s => s.toLowerCase()));
    const dedupe = arr => {
      const seen = new Set(), out = [];
      for (const x of arr) { const k = x.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(x); } }
      return out;
    };
    let res;
    if (mode.startsWith('B minus')) res = dedupe(listB.filter(x => !setA.has(x.toLowerCase())));
    else if (mode.startsWith('Symmetric')) res = dedupe([...listA.filter(x => !setB.has(x.toLowerCase())), ...listB.filter(x => !setA.has(x.toLowerCase()))]);
    else res = dedupe(listA.filter(x => !setB.has(x.toLowerCase())));
    return res.length ? res.join('\n') : 'No differences.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "alpha\nbeta\ngamma\n---\nbeta\ndelta",
      modes: ["A minus B (in A, not B)","B minus A (in B, not A)","Symmetric difference (A ⊕ B)"],
      code: true,
      placeholder: "Paste List A, then \"---\", then List B…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
