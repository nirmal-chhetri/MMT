(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['morse'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_OUTPUT_CHARS = 1000000;
  const encoder = new TextEncoder();

  const CHAR_TO_MORSE = Object.assign(Object.create(null), {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
    I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
    Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
    Y: '-.--', Z: '--..',
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
    '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--',
    '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...',
    ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', '_': '..--.-',
    '"': '.-..-.', '$': '...-..-', '@': '.--.-.'
  });

  const MORSE_TO_CHAR = Object.create(null);
  for (const [ch, code] of Object.entries(CHAR_TO_MORSE)) {
    MORSE_TO_CHAR[code] = ch;
  }

  function assertInput(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
  }

  function textToMorse(input) {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const outLines = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) { outLines.push(''); continue; }
      const words = trimmed.split(/\s+/);
      const encodedWords = [];
      for (const word of words) {
        const letters = [];
        for (const ch of word.toUpperCase()) {
          const code = CHAR_TO_MORSE[ch];
          if (!code) {
            throw new Error(`Unsupported character "${ch}" for International Morse code. Use A–Z, 0–9, and basic punctuation.`);
          }
          letters.push(code);
        }
        encodedWords.push(letters.join(' '));
      }
      outLines.push(encodedWords.join(' / '));
    }
    const out = outLines.join('\n');
    if (out.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return out;
  }

  function morseToText(input) {
    assertInput(input);
    const lines = input.replace(/\r\n?/g, '\n').split('\n');
    const outLines = [];
    for (const line of lines) {
      const normalized = line.replace(/[·•]/g, '.').replace(/[—–_]/g, '-').trim();
      if (!normalized) { outLines.push(''); continue; }
      const wordChunks = normalized.split(/\s*[/|]\s*|\s{3,}/);
      const decodedWords = [];
      for (let w = 0; w < wordChunks.length; w++) {
        const chunk = wordChunks[w].trim();
        if (!chunk) continue;
        const symbols = chunk.split(/\s+/);
        let word = '';
        for (const sym of symbols) {
          const ch = MORSE_TO_CHAR[sym];
          if (!ch) {
            throw new Error(`Unknown Morse sequence "${sym}". Use dots (.), dashes (-), spaces, and "/" between words.`);
          }
          word += ch;
        }
        decodedWords.push(word);
      }
      outLines.push(decodedWords.join(' '));
    }
    return outLines.join('\n');
  }

  function translateMorse(input, mode = 'Text to Morse') {
    return mode === 'Morse to Text' ? morseToText(input) : textToMorse(input);
  }

  return {
    MAX_INPUT_BYTES,
    MAX_OUTPUT_CHARS,
    CHAR_TO_MORSE,
    MORSE_TO_CHAR,
    textToMorse,
    morseToText,
    translateMorse,
    panelConfig: {
      sample: 'SOS! MMT 2026',
      modes: ['Text to Morse', 'Morse to Text'],
      code: true,
      placeholder: 'Type text or Morse code (use "/" between words)…',
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: translateMorse
    }
  };
}));
