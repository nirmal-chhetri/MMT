(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["html-heading-outline"] = factory();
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

function run(input, mode = 'Indented outline + WCAG level audit') {
    assertInput(input);
    const hs = [];
    for (const m of input.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) {
      hs.push({ level: Number(m[1]), text: m[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() });
    }
    if (!hs.length) return 'No <h1>–<h6> headings found.';
    if (mode.startsWith('Markdown')) {
      return hs.map(h => '  '.repeat(h.level - 1) + '- ' + h.text).join('\n');
    }
    const warns = [];
    const h1s = hs.filter(h => h.level === 1).length;
    if (h1s === 0) warns.push('Missing <h1> heading.');
    if (h1s > 1) warns.push('Multiple <h1> headings (' + h1s + ').');
    for (let i = 1; i < hs.length; i++) {
      if (hs[i].level > hs[i - 1].level + 1) warns.push('Skipped level: H' + hs[i - 1].level + ' -> H' + hs[i].level + ' ("' + hs[i].text + '").');
    }
    const tree = hs.map(h => '  '.repeat(h.level - 1) + 'H' + h.level + ': ' + h.text);
    return [...tree, '', warns.length ? 'Warnings:\n- ' + warns.join('\n- ') : 'Heading hierarchy: OK (0 skipped levels).'].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "<h1>Main Title</h1><h2>Section A</h2><h4>Skipped H3</h4><h2>Section B</h2>",
      modes: ["Indented outline + WCAG level audit","Markdown TOC list"],
      code: true,
      placeholder: "Paste HTML document or fragment…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
