(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["jsonld-faq-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 100,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }

const safeScriptJson = obj => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');
  function run(input, mode = 'FAQPage (<script> tag)') {
    assertInput(input);
    const items = [];
    let curQ = '', curA = '';
    const flush = () => {
      if (curQ && curA) {
        items.push({ '@type': 'Question', name: curQ.trim(), acceptedAnswer: { '@type': 'Answer', text: curA.trim() } });
      }
      curQ = ''; curA = '';
    };
    for (const l of input.replace(/\r\n?/g, '\n').split('\n')) {
      const qm = /^Q\s*:\s*(.+)$/i.exec(l.trim());
      const am = /^A\s*:\s*(.+)$/i.exec(l.trim());
      if (qm) { flush(); curQ = qm[1]; }
      else if (am) { curA = curA ? curA + ' ' + am[1] : am[1]; }
      else if (l.trim() && curA) { curA += ' ' + l.trim(); }
    }
    flush();
    if (!items.length) throw new Error('Provide at least one "Q: ..." and "A: ..." pair.');
    const doc = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items };
    const json = safeScriptJson(doc);
    if (mode === 'Raw JSON-LD only') return json;
    return '<script type="application/ld+json">\n' + json + '\n</script>';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Q: Does MMT upload my files?\nA: Never. Every tool runs locally in your browser with zero network requests.\n\nQ: Can I open MMT offline?\nA: Yes, both the static site and direct file:// mode work completely offline.",
      modes: ["FAQPage (<script> tag)","Raw JSON-LD only"],
      code: true,
      placeholder: "Enter Q: question and A: answer pairs…",
      limitText: 'Up to 100,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
