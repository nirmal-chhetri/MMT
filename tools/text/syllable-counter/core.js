(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["syllable-counter"] = factory();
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

function countWord(raw) {
    const w = raw.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    let s = w.replace(/(?:[^laeiouy]es|ed|e)$/, '').replace(/^y/, '');
    const m = s.match(/[aeiouy]{1,2}/g);
    let n = m ? m.length : 1;
    if (/(?:ia|eo|io|ua)/.test(w)) n++;
    if (w.endsWith('le') && w.length > 2 && !/[aeiouy]/.test(w[w.length - 3])) n++;
    return Math.max(1, n);
  }
  function run(input, mode = 'Per-line & total (Haiku check)') {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const allWords = input.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || [];
    if (!allWords.length) return 'Syllables: 0\nWords: 0';
    if (mode === 'Per-word breakdown') {
      return allWords.map(w => w + ' (' + countWord(w) + ')').join(' · ');
    }
    const totalSyl = allWords.reduce((a, w) => a + countWord(w), 0);
    if (mode === 'Readability summary') {
      const sents = Math.max(1, (input.match(/[.!?]+/g) || []).length);
      const ease = 206.835 - 1.015 * (allWords.length / sents) - 84.6 * (totalSyl / allWords.length);
      const fk = 0.39 * (allWords.length / sents) + 11.8 * (totalSyl / allWords.length) - 15.59;
      return [
        'Words:               ' + allWords.length,
        'Estimated syllables: ' + totalSyl,
        'Syllables/word:      ' + (totalSyl / allWords.length).toFixed(2),
        'Flesch Reading Ease: ' + ease.toFixed(1),
        'Flesch-Kincaid Grade:' + ' ' + Math.max(0, fk).toFixed(1)
      ].join('\n');
    }
    const lineCounts = lines.map(l => {
      const ws = l.match(/[A-Za-z]+/g) || [];
      return { text: l, n: ws.reduce((a, w) => a + countWord(w), 0) };
    });
    const nonEmpty = lineCounts.filter(x => x.text.trim());
    const isHaiku = nonEmpty.length === 3 && nonEmpty[0].n === 5 && nonEmpty[1].n === 7 && nonEmpty[2].n === 5;
    return [
      ...lineCounts.map((x, i) => 'L' + (i + 1) + ' [' + String(x.n).padStart(2) + ']: ' + x.text),
      '',
      'Total: ' + totalSyl + ' syllables across ' + allWords.length + ' words' + (nonEmpty.length === 3 ? (isHaiku ? ' · 5-7-5 Haiku match!' : ' · Pattern: ' + nonEmpty.map(x => x.n).join('-')) : '')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "An old silent pond\nA frog jumps into the pond\nSplash silence again",
      modes: ["Per-line & total (Haiku check)","Per-word breakdown","Readability summary"],
      code: true,
      placeholder: "Type lines of poetry or prose…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
