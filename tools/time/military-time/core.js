(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["military-time"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertClockTime(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter 24-hour (14:30, 1430) or 12-hour (2:30 PM) time.');
    let h, m, sec = null, detected;
    const m12 = /^(\d{1,2})(?::(\d{2})(?::(\d{2}))?)?\s*(am|pm)$/i.exec(s);
    const m24c = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(s);
    const mMil = /^(\d{2})(\d{2})(?:\s*(?:hrs?|hours?))?$/i.exec(s);
    if (m12) {
      detected = '12-hour';
      const h12 = Number(m12[1]);
      m = m12[2] !== undefined ? Number(m12[2]) : 0;
      sec = m12[3] !== undefined ? Number(m12[3]) : null;
      const ap = m12[4].toUpperCase();
      if (h12 < 1 || h12 > 12 || m > 59 || (sec !== null && sec > 59)) throw new Error('12-hour time must have hour 1–12 and min/sec 00–59.');
      h = ap === 'AM' ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
    } else if (m24c) {
      detected = '24-hour';
      h = Number(m24c[1]); m = Number(m24c[2]); sec = m24c[3] !== undefined ? Number(m24c[3]) : null;
      if (h > 23 || m > 59 || (sec !== null && sec > 59)) throw new Error('24-hour time must be between 00:00 and 23:59:59.');
    } else if (mMil) {
      detected = 'Military (4-digit)';
      h = Number(mMil[1]); m = Number(mMil[2]);
      if (h > 23 || m > 59) throw new Error('Military time must be between 0000 and 2359.');
    } else {
      throw new Error('Unrecognized time format. Examples: 00:00, 1430, 2:30 PM, 12:00 AM.');
    }
    const pad = n => String(n).padStart(2, '0');
    const suffix = sec !== null ? ':' + pad(sec) : '';
    const period = h >= 12 ? 'PM' : 'AM';
    const h12Out = h % 12 === 0 ? 12 : h % 12;
    return {
      detected,
      time24: `${pad(h)}:${pad(m)}${suffix}`,
      military: `${pad(h)}${pad(m)} hrs`,
      time12: `${h12Out}:${pad(m)}${suffix} ${period}`
    };
  }
  function run(input, mode = 'Auto convert') {
    const r = convertClockTime(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Detected : ${r.detected}`,
      `24-hour  : ${r.time24}`,
      `Military : ${r.military}`,
      `12-hour  : ${r.time12}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, convertClockTime, run, panelConfig: {
    sample: '17:45', modes: ['Auto convert', 'JSON'], code: true,
    placeholder: 'e.g., 00:00, 1730, 17:45, or 5:45 PM…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
