(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["title-case-ap"] = factory();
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

const AP_MINOR = new Set('a an and as at but by for if in nor of off on or per so the to up via yet'.split(' '));
  const CHI_MINOR = new Set('a an and as at but by for from in into nor of off on onto or over per the to up upon with yet'.split(' '));
  function capWord(w) {
    if (!w) return w;
    if (/^[A-Z0-9]{2,}$/.test(w)) return w;
    return w.replace(/[\p{L}]/u, c => c.toUpperCase());
  }
  function titleLine(line, minorSet, allowLongMinor) {
    const tokens = line.split(/(\s+)/);
    const wordIdx = [];
    tokens.forEach((t, i) => { if (/[\p{L}]/u.test(t)) wordIdx.push(i); });
    const first = wordIdx[0], last = wordIdx[wordIdx.length - 1];
    return tokens.map((tok, idx) => {
      if (!/[\p{L}]/u.test(tok)) return tok;
      const parts = tok.split('-');
      return parts.map((p, pi) => {
        if (/^[A-Z0-9]{2,}$/.test(p)) return p;
        const low = p.toLowerCase();
        const plain = low.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
        const force = idx === first || idx === last || pi === parts.length - 1 && parts.length > 1 || (idx > 0 && /[:?!.—–]$/.test(tokens[idx - 2] || ''));
        if (!force && (allowLongMinor || plain.length < 4) && minorSet.has(plain)) return low;
        return capWord(low);
      }).join('-');
    }).join('');
  }
  function sentenceLine(line) {
    return line.toLowerCase().replace(/(^|[.!?]\s+)([\p{L}])/gu, (_, p, c) => p + c.toUpperCase());
  }
  function run(input, mode = 'AP Style') {
    assertInput(input);
    const eol = input.includes('\r\n') ? '\r\n' : '\n';
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    if (mode === 'Sentence case') return lines.map(sentenceLine).join(eol);
    const minor = mode === 'Chicago Style' ? CHI_MINOR : AP_MINOR;
    return lines.map(l => titleLine(l, minor, mode === 'Chicago Style')).join(eol);
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "how to build a fast and offline tool in the browser",
      modes: ["AP Style","Chicago Style","Sentence case"],
      code: false,
      placeholder: "Type or paste headlines (one per line)…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
