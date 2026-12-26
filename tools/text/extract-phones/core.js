(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-phones"] = factory();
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

const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\d{3,4}[\s.-]\d{3,4}(?:[\s.-]\d{2,4})?/g;
  function run(input, mode = 'Unique as found') {
    assertInput(input);
    const raw = (input.match(PHONE_RE) || []).map(s => s.trim()).filter(s => {
      const d = s.replace(/\D/g, '');
      return d.length >= 7 && d.length <= 15 && !/^\d{4}-\d{2}-\d{2}$/.test(s);
    });
    if (!raw.length) return 'No phone numbers found.';
    if (mode === 'Keep duplicates') return raw.join('\n');
    if (mode === 'Normalized digits / E.164') {
      return [...new Set(raw.map(s => (s.startsWith('+') ? '+' : '') + s.replace(/\D/g, '')))].join('\n');
    }
    return [...new Set(raw)].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Support: +1 (555) 014-8920, UK +44 20 7946 0958, Local 555-0199.",
      modes: ["Unique as found","Normalized digits / E.164","Keep duplicates"],
      code: true,
      placeholder: "Paste notes or directories containing phone numbers…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
