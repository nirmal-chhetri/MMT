(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['text-stats'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();

  function countSyllables(word) {
    const clean = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return 0;
    if (clean.length <= 3) return 1;
    const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const groups = trimmed.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  function analyzeText(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
    const trimmed = input.replace(/\r\n?/g, '\n').trim();
    if (!trimmed) {
      return { words: 0, uniqueWords: 0, sentences: 0, syllables: 0, avgWordLen: 0, fleschEase: 0, fkGrade: 0, topWords: [] };
    }

    const words = trimmed.match(/\p{L}[\p{L}\p{N}'’-]*/gu) || [];
    const wordCount = words.length;
    const sentenceMatches = trimmed.split(/[.!?]+(?:\s|$)|\n{2,}/).filter(s => /\p{L}|\p{N}/u.test(s));
    const sentences = Math.max(wordCount ? 1 : 0, sentenceMatches.length);

    let syllables = 0;
    let totalLetters = 0;
    const freq = new Map();
    for (const raw of words) {
      const w = raw.toLowerCase().replace(/^['’-]+|['’-]+$/g, '');
      if (!w) continue;
      totalLetters += Array.from(w).length;
      syllables += countSyllables(w);
      freq.set(w, (freq.get(w) || 0) + 1);
    }

    const avgWordLen = wordCount ? Number((totalLetters / wordCount).toFixed(2)) : 0;
    const wps = sentences ? wordCount / sentences : 0;
    const spw = wordCount ? syllables / wordCount : 0;
    const fleschEase = wordCount ? Number((206.835 - 1.015 * wps - 84.6 * spw).toFixed(1)) : 0;
    const fkGrade = wordCount ? Number(Math.max(0, 0.39 * wps + 11.8 * spw - 15.59).toFixed(1)) : 0;

    const topWords = [...freq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 20);

    return {
      words: wordCount,
      uniqueWords: freq.size,
      sentences,
      syllables,
      avgWordLen,
      fleschEase,
      fkGrade,
      topWords
    };
  }

  function easeLabel(score) {
    if (score >= 90) return 'Very easy';
    if (score >= 80) return 'Easy';
    if (score >= 70) return 'Fairly easy';
    if (score >= 60) return 'Standard';
    if (score >= 50) return 'Fairly difficult';
    if (score >= 30) return 'Difficult';
    return 'Very confusing';
  }

  function formatTextStats(input, mode = 'Full report') {
    const s = analyzeText(input);
    if (!s.words) return 'Enter text with words to analyze.';
    const freqLines = s.topWords.map(([w, c], i) => {
      const pct = ((c / s.words) * 100).toFixed(1);
      return `${String(i + 1).padStart(2, ' ')}. ${w} — ${c} (${pct}%)`;
    });
    if (mode === 'Top 20 word frequency') {
      return freqLines.join('\n');
    }
    const summary = [
      `Words:                ${s.words.toLocaleString()} (${s.uniqueWords.toLocaleString()} unique)`,
      `Sentences:            ${s.sentences.toLocaleString()}`,
      `Syllables (est.):     ${s.syllables.toLocaleString()}`,
      `Avg. word length:     ${s.avgWordLen} chars`,
      `Flesch Reading Ease:  ${s.fleschEase} (${easeLabel(s.fleschEase)})`,
      `Flesch-Kincaid Grade: ${s.fkGrade}`
    ];
    if (mode === 'Readability only') return summary.join('\n');
    return summary.join('\n') + '\n\nTop words:\n' + freqLines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, countSyllables, analyzeText, formatTextStats,
    panelConfig: {
      sample: 'Clear writing helps people act quickly. Short sentences keep ideas direct and easy to follow. Local browser tools stay fast and keep private drafts on your own device.',
      modes: ['Full report', 'Readability only', 'Top 20 word frequency'],
      code: true,
      placeholder: 'Paste an article, paragraph, or draft to inspect readability…',
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatTextStats
    }
  };
}));
