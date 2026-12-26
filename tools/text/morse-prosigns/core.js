(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["morse-prosigns"] = factory();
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

const PROSIGNS = {
    SOS: ['...---...', 'Distress signal (Save Our Souls)'],
    AR: ['.-.-.', 'End of message / Out'],
    AS: ['.-...', 'Wait / Stand by'],
    BT: ['-...-', 'Break / New paragraph (=)'],
    BK: ['-...-.-', 'Break-in / Invite reply'],
    CT: ['-.-.-', 'Start copying / Attention'],
    KN: ['-.--.', 'Go ahead, named station only'],
    SK: ['...-.-', 'End of contact / Silent Key'],
    SN: ['...-.', 'Understood / Verified'],
    HH: ['........', 'Correction / Error (8 dits)'],
    CQ: ['-.-. --.-', 'Calling any station'],
    QTH: ['--.- - ....', 'My location is… / What is your location?'],
    QSL: ['--.- ... .-..', 'I acknowledge receipt'],
    QRM: ['--.- .-. --', 'Man-made interference'],
    QRN: ['--.- .-. -.', 'Static / atmospheric noise'],
    QRT: ['--.- .-. -', 'Stop sending / closing station'],
    QRZ: ['--.- .-. --..', 'Who is calling me?'],
    QSO: ['--.- ... ---', 'Direct two-way radio contact']
  };
  const BY_CODE = Object.fromEntries(Object.entries(PROSIGNS).map(([k, [c, d]]) => [c, [k, d]]));
  function run(input, mode = 'Lookup / Decode prosigns & Q-codes') {
    assertInput(input);
    if (mode === 'Reference table') {
      return Object.entries(PROSIGNS).map(([k, [c, d]]) => k.padEnd(5) + c.padEnd(14) + d).join('\n');
    }
    const tokens = input.trim().split(/[\s,/]+/).filter(Boolean);
    if (!tokens.length) return Object.entries(PROSIGNS).map(([k, [c, d]]) => k.padEnd(5) + c.padEnd(14) + d).join('\n');
    if (mode === 'Encode to Morse patterns') {
      return tokens.map(t => {
        const hit = PROSIGNS[t.toUpperCase()];
        return hit ? t.toUpperCase() + ': ' + hit[0] : t + ': (unknown prosign)';
      }).join('\n');
    }
    return tokens.map(t => {
      const up = t.toUpperCase();
      if (PROSIGNS[up]) return up.padEnd(5) + PROSIGNS[up][0].padEnd(14) + PROSIGNS[up][1];
      if (BY_CODE[t]) return BY_CODE[t][0].padEnd(5) + t.padEnd(14) + BY_CODE[t][1];
      return t + ': not in prosign/Q-code table';
    }).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "SOS AR BT SK QTH",
      modes: ["Lookup / Decode prosigns & Q-codes","Encode to Morse patterns","Reference table"],
      code: true,
      placeholder: "Enter prosigns (SOS, AR, BT, SK), Q-codes (QTH, QSL), or Morse…",
      limitText: 'Up to 100,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
