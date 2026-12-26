(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["extract-dates"] = factory();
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

const MON = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';
  const ALL_RE = new RegExp(
    '\\b(?:\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])|(?:0?[1-9]|1[0-2])[\\/.](?:0?[1-9]|[12]\\d|3[01])[\\/.](?:19|20)\\d{2}|(?:0?[1-9]|[12]\\d|3[01])\\s+' + MON + '\\s+(?:19|20)\\d{2}|' + MON + '\\s+(?:0?[1-9]|[12]\\d|3[01])(?:st|nd|rd|th)?,?\\s+(?:19|20)\\d{2})\\b',
    'gi'
  );
  const ISO_RE = /\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/g;
  function run(input, mode = 'All dates (unique)') {
    assertInput(input);
    const raw = input.match(mode.startsWith('ISO') ? ISO_RE : ALL_RE) || [];
    if (!raw.length) return 'No dates found.';
    const list = mode.includes('unique') ? [...new Set(raw)] : raw;
    return list.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "Release on 2026-05-14, audit on 06/01/2026, review on Dec 24, 2026, and kickoff 15 Jan 2027.",
      modes: ["All dates (unique)","All dates (keep duplicates)","ISO YYYY-MM-DD only"],
      code: true,
      placeholder: "Paste logs, notes, or documents containing dates…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
