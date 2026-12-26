(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["reading-level-ari"] = factory();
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

function run(input, mode = 'ARI & Coleman-Liau report') {
    assertInput(input);
    const words = input.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
    if (!words.length) return 'Enter prose to score readability.';
    const chars = words.reduce((a, w) => a + Array.from(w.replace(/[^\p{L}\p{N}]/gu, '')).length, 0);
    const sents = Math.max(1, (input.match(/[.!?]+/g) || []).length);
    const ari = normZero(4.71 * (chars / words.length) + 0.5 * (words.length / sents) - 21.43);
    const L = (chars / words.length) * 100;
    const S = (sents / words.length) * 100;
    const cli = normZero(0.0588 * L - 0.296 * S - 15.8);
    const grade = Math.max(1, Math.min(14, Math.ceil(ari)));
    const age = grade >= 14 ? '18–22+ (College)' : (grade + 4) + '–' + (grade + 5) + ' years (Grade ' + grade + ')';
    if (mode === 'JSON metrics') return JSON.stringify({ words: words.length, sentences: sents, characters: chars, ari: Number(ari.toFixed(2)), colemanLiau: Number(cli.toFixed(2)), grade, age }, null, 2);
    return [
      'ARI Score:            ' + ari.toFixed(2),
      'Estimated Level:      ' + age,
      'Coleman-Liau Index:   ' + cli.toFixed(2),
      'Words / Sentences:    ' + words.length + ' / ' + sents,
      'Avg chars/word:       ' + (chars / words.length).toFixed(2),
      'Avg words/sentence:   ' + (words.length / sents).toFixed(1)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Clear writing uses short sentences and familiar words. Technical guides should help readers verify each step quickly.",
      modes: ["ARI & Coleman-Liau report","JSON metrics"],
      code: true,
      placeholder: "Paste prose or documentation to score readability…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
