(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-domains"] = factory();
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

const DOM_RE = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,24})\b/gi;
  const MULTI_TLD = new Set(['co.uk','org.uk','ac.uk','com.au','co.jp','co.in','com.br']);
  function rootDomain(host) {
    const p = host.split('.');
    if (p.length <= 2) return host;
    const last2 = p.slice(-2).join('.');
    return MULTI_TLD.has(last2) && p.length >= 3 ? p.slice(-3).join('.') : last2;
  }
  function run(input, mode = 'Unique hostnames') {
    assertInput(input);
    const raw = (input.match(DOM_RE) || []).map(d => d.toLowerCase());
    if (!raw.length) return 'No domains found.';
    if (mode === 'Root domains (eTLD+1 approx)') return [...new Set(raw.map(rootDomain))].sort().join('\n');
    if (mode === 'Sorted with counts') {
      const m = new Map();
      for (const d of raw) m.set(d, (m.get(d) || 0) + 1);
      return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([d, c]) => c + '\t' + d).join('\n');
    }
    return [...new Set(raw)].sort().join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Visit https://docs.example.invalid/guide, mail ada@mail.example.invalid, or ping sub.demo.test.",
      modes: ["Unique hostnames","Root domains (eTLD+1 approx)","Sorted with counts"],
      code: true,
      placeholder: "Paste URLs, emails, or logs containing domain names…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
