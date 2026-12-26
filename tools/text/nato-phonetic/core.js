(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['nato-phonetic'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();

  const CHAR_TO_NATO = Object.assign(Object.create(null), {
    A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot',
    G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima',
    M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
    S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey',
    X: 'X-ray', Y: 'Yankee', Z: 'Zulu',
    '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three', '4': 'Four',
    '5': 'Five', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Niner'
  });

  const NATO_TO_CHAR = Object.create(null);
  for (const [k, v] of Object.entries(CHAR_TO_NATO)) {
    NATO_TO_CHAR[v.toLowerCase()] = k;
  }
  NATO_TO_CHAR.alpha = 'A';
  NATO_TO_CHAR.juliet = 'J';
  NATO_TO_CHAR.xray = 'X';
  NATO_TO_CHAR.nine = '9';

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }

  function textToNato(input) {
    assertInput(input);
    return input.replace(/\r\n?/g, '\n').split('\n').map(line => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      return trimmed.split(/\s+/).map(word =>
        Array.from(word).map(ch => CHAR_TO_NATO[ch.toUpperCase()] || ch).join(' ')
      ).join(' / ');
    }).join('\n');
  }

  function natoToText(input) {
    assertInput(input);
    return input.replace(/\r\n?/g, '\n').split('\n').map(line => {
      const trimmed = line.trim();
      if (!trimmed) return '';
      return trimmed.split(/\s*[/|]\s*/).map(group => {
        const tokens = group.trim().split(/\s+/).filter(Boolean);
        let word = '';
        for (const tok of tokens) {
          const low = tok.toLowerCase();
          if (Object.prototype.hasOwnProperty.call(NATO_TO_CHAR, low)) {
            word += NATO_TO_CHAR[low];
          } else if (tok.length === 1) {
            word += tok;
          } else {
            throw new Error(`Unknown NATO code word "${tok}". Use standard words like Alfa, Bravo, Charlie, or "/" between words.`);
          }
        }
        return word;
      }).join(' ');
    }).join('\n');
  }

  function convertNato(input, mode = 'Text to NATO') {
    return mode === 'NATO to Text' ? natoToText(input) : textToNato(input);
  }

  return {
    MAX_INPUT_BYTES, CHAR_TO_NATO, textToNato, natoToText, convertNato,
    panelConfig: {
      sample: 'MMT 42',
      modes: ['Text to NATO', 'NATO to Text'],
      placeholder: 'Type text or NATO phonetic words (use "/" between words)…',
      limitText: 'Up to 200,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertNato
    }
  };
}));
