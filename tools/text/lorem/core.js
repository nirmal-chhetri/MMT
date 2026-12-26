(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['lorem'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const LIMITS = Object.assign(Object.create(null), {
    paragraphs: { min: 1, max: 50 },
    sentences: { min: 1, max: 100 },
    words: { min: 1, max: 500 }
  });

  const CLASSIC_SENTENCE = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';
  const CLASSIC_WORDS = ['Lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua'];

  const WORDS = (
    'ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum pellentesque habitant morbi tristique senectus netus malesuada fames turpis egestas integer feugiat scelerisque varius morbi enim nunc faucibus vitae aliquet nec ullamcorper sit amet risus nullam eget felis lobortis mattis aliquam purus massa tempor nec feugiat nisl pretium fusce placerat orci nulla'
  ).split(' ');

  const SENTENCE_LENS = [10, 12, 9, 13, 11, 8, 14, 10];
  const PARA_LENS = [4, 5, 4, 5, 3];

  function buildSentence(state) {
    const len = SENTENCE_LENS[state.sIdx++ % SENTENCE_LENS.length];
    const parts = [];
    for (let i = 0; i < len; i++) {
      let w = WORDS[state.wIdx++ % WORDS.length];
      if (i === 0) w = w[0].toUpperCase() + w.slice(1);
      if (len >= 11 && i === Math.floor(len / 2) - 1) w += ',';
      parts.push(w);
    }
    return parts.join(' ') + '.';
  }

  function generateLorem(options = {}) {
    const mode = options.mode || 'paragraphs';
    if (!Object.prototype.hasOwnProperty.call(LIMITS, mode)) {
      throw new Error('Choose paragraphs, sentences, or words.');
    }
    const { min, max } = LIMITS[mode];
    const count = options.count === undefined ? (mode === 'words' ? 50 : 3) : Number(options.count);
    if (!Number.isInteger(count) || count < min || count > max) {
      throw new Error(`Count for ${mode} must be an integer between ${min} and ${max}.`);
    }
    const startClassic = options.startClassic !== false;
    const state = { wIdx: 0, sIdx: 0 };

    let text = '';
    let paragraphCount = 1;
    let sentenceCount = 1;

    if (mode === 'words') {
      const out = [];
      if (startClassic) {
        for (let i = 0; i < count && i < CLASSIC_WORDS.length; i++) out.push(CLASSIC_WORDS[i]);
      }
      while (out.length < count) {
        let w = WORDS[state.wIdx++ % WORDS.length];
        if (out.length === 0) w = w[0].toUpperCase() + w.slice(1);
        out.push(w);
      }
      text = out.join(' ') + '.';
      paragraphCount = 1;
      sentenceCount = 1;
    } else if (mode === 'sentences') {
      const sents = [];
      if (startClassic) sents.push(CLASSIC_SENTENCE);
      while (sents.length < count) sents.push(buildSentence(state));
      text = sents.join(' ');
      paragraphCount = 1;
      sentenceCount = sents.length;
    } else {
      const paras = [];
      let totalSents = 0;
      for (let p = 0; p < count; p++) {
        const nSents = PARA_LENS[p % PARA_LENS.length];
        const sents = [];
        if (p === 0 && startClassic) sents.push(CLASSIC_SENTENCE);
        while (sents.length < nSents) sents.push(buildSentence(state));
        totalSents += sents.length;
        paras.push(sents.join(' '));
      }
      text = paras.join('\n\n');
      paragraphCount = paras.length;
      sentenceCount = totalSents;
    }

    const words = text.match(/\S+/g)?.length || 0;
    return {
      text,
      mode,
      count,
      words,
      sentences: sentenceCount,
      paragraphs: paragraphCount,
      characters: text.length
    };
  }

  return {
    MAX_INPUT_BYTES,
    LIMITS,
    CLASSIC_SENTENCE,
    generateLorem
  };
}));
