(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["title-case-mla"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const MLA_MINOR = new Set('a an the and but for nor or so yet as at by down from in into like near of off on onto out over past per to up upon with'.split(' '));
  function cap(w) {
    if (/^[A-Z0-9]{2,}$/.test(w)) return w;
    return w.replace(/[\p{L}]/u, c => c.toUpperCase());
  }
  function fmtLine(line, apa) {
    const toks = line.split(/(\s+)/);
    const idxs = [];
    toks.forEach((t, i) => { if (/[\p{L}]/u.test(t)) idxs.push(i); });
    const first = idxs[0], last = idxs[idxs.length - 1];
    return toks.map((tok, idx) => {
      if (!/[\p{L}]/u.test(tok)) return tok;
      const afterColon = idx >= 2 && /[:?!.—–]$/.test(toks[idx - 2] || '');
      const parts = tok.split('-');
      return parts.map((p, pi) => {
        if (/^[A-Z0-9]{2,}$/.test(p)) return p;
        const low = p.toLowerCase();
        const plain = low.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
        const force = idx === first || idx === last || afterColon || (parts.length > 1 && pi === 0 && !MLA_MINOR.has(plain));
        if (!force && MLA_MINOR.has(plain) && (!apa || plain.length < 4)) return low;
        return cap(low);
      }).join('-');
    }).join('');
  }
  function run(input, mode = 'MLA 9th Edition') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const apa = mode.startsWith('APA');
    return input.replace(/\r\n?/g, '\n').split('\n').map(l => fmtLine(l, apa)).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "a study of local tools in the modern browser: an empirical review",
      modes: ["MLA 9th Edition","APA 7th Edition (4+ letters cap)"],
      code: false,
      placeholder: "Paste paper or book titles (one per line)…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
