(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lorem-html-blocks"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Semantic <article> sections') {
    assertInput(input);
    const n = Number(input.trim() || '2');
    if (!Number.isInteger(n) || n < 1 || n > 20) throw new Error('Enter a whole number between 1 and 20.');
    if (mode.startsWith('Feature')) {
      const cards = Array.from({ length: n }, (_, i) => '  <article class="card">\n    <h3>Feature ' + (i + 1) + '</h3>\n    <p>Synthetic placeholder copy for responsive layout verification.</p>\n  </article>');
      return '<section class="cards">\n' + cards.join('\n') + '\n</section>';
    }
    return Array.from({ length: n }, (_, i) => [
      '<article>',
      '  <h2>Section ' + (i + 1) + '</h2>',
      '  <p>Deterministic placeholder paragraph for local CSS and typography checks.</p>',
      '  <ul><li>Item A</li><li>Item B</li></ul>',
      '</article>'
    ].join('\n')).join('\n\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "2",
      modes: ["Semantic <article> sections","Feature card grid HTML"],
      code: true,
      placeholder: "Enter block count (1–20)…",
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
