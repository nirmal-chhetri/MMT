(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['typing-test'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const WORDS = [
    'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it',
    'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this',
    'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or',
    'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so',
    'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when',
    'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'into',
    'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now',
    'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use',
    'two', 'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want',
    'because', 'any', 'these', 'give', 'day', 'most', 'us', 'find', 'here', 'thing',
    'many', 'right', 'still', 'hand', 'place', 'world', 'life', 'call', 'part', 'small',
    'great', 'line', 'turn', 'move', 'live', 'point', 'play', 'home', 'read', 'write',
    'word', 'keep', 'next', 'open', 'seem', 'both', 'mark', 'note', 'plan', 'form',
    'light', 'sound', 'clear', 'quick', 'brown', 'focus', 'build', 'learn', 'speed', 'track',
    'check', 'scale', 'draft', 'guide', 'chart', 'frame', 'model', 'logic', 'input', 'clock',
    'sheet', 'paper', 'table', 'stack', 'shift', 'enter', 'space', 'press', 'board', 'touch'
  ];

  function pickIndex(count, draw) {
    const next = draw || (() => {
      const arr = new Uint32Array(1);
      crypto.getRandomValues(arr);
      return arr[0];
    });
    const limit = 2 ** 32 - (2 ** 32 % count);
    let val;
    do { val = next(); } while (val >= limit);
    return val % count;
  }

  function generatePassage(count = 40, draw) {
    if (!Number.isInteger(count) || count < 5 || count > 200) {
      throw new Error('Word count must be a whole number between 5 and 200.');
    }
    const out = [];
    let prev = '';
    for (let i = 0; i < count; i++) {
      let word = WORDS[pickIndex(WORDS.length, draw)];
      if (word === prev) {
        word = WORDS[(WORDS.indexOf(word) + 1) % WORDS.length];
      }
      prev = word;
      out.push(word);
    }
    return out.join(' ');
  }

  function computeTypingStats(target, typed, elapsedMs) {
    const src = typeof target === 'string' ? target : '';
    const got = typeof typed === 'string' ? typed : '';
    const ms = Number.isFinite(elapsedMs) && elapsedMs > 0 ? elapsedMs : 0;
    const totalChars = got.length;
    let correctChars = 0;
    let incorrectChars = 0;
    for (let i = 0; i < totalChars; i++) {
      if (i < src.length && got[i] === src[i]) {
        correctChars++;
      } else {
        incorrectChars++;
      }
    }
    const minutes = ms / 60000;
    const rawWpm = minutes > 0 ? Math.round((totalChars / 5) / minutes) : 0;
    const wpm = minutes > 0 ? Math.max(0, Math.round((correctChars / 5) / minutes)) : 0;
    const accuracy = totalChars > 0 ? Math.round((correctChars / totalChars) * 1000) / 10 : 100;
    const finished = src.length > 0 && totalChars >= src.length;
    return {
      wpm,
      rawWpm,
      accuracy,
      correctChars,
      incorrectChars,
      totalChars,
      finished
    };
  }

  return {
    WORDS,
    generatePassage,
    computeTypingStats
  };
}));
