(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['epoch-duration'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const MAX_TOTAL_MS = 1e15;
  const encoder = new TextEncoder();

  const UNIT_MS = {
    ms: 1, millisecond: 1, milliseconds: 1, msec: 1, msecs: 1,
    s: 1000, sec: 1000, secs: 1000, second: 1000, seconds: 1000,
    m: 60000, min: 60000, mins: 60000, minute: 60000, minutes: 60000,
    h: 3600000, hr: 3600000, hrs: 3600000, hour: 3600000, hours: 3600000,
    d: 86400000, day: 86400000, days: 86400000,
    w: 604800000, wk: 604800000, wks: 604800000, week: 604800000, weeks: 604800000
  };

  function cleanNum(n) {
    const v = Number(n.toPrecision(12));
    return Object.is(v, -0) ? 0 : v;
  }

  function parseToMs(raw, mode = 'Auto-detect') {
    if (typeof raw !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(raw).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 4,096 byte limit.');
    }
    const text = raw.trim();
    if (!text) throw new Error('Enter a duration such as 9000, 01:30:00, 2d 4h 30m, or PT1H30M.');

    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) {
      const n = Number(text);
      if (!Number.isFinite(n)) throw new Error('Enter a finite duration value.');
      const mult = mode === 'From milliseconds' ? 1
        : mode === 'From minutes' ? 60000
          : mode === 'From hours' ? 3600000
            : 1000;
      const ms = n * mult;
      if (!Number.isFinite(ms) || Math.abs(ms) > MAX_TOTAL_MS) {
        throw new Error('Duration exceeds the supported range.');
      }
      return { ms: Object.is(ms, -0) ? 0 : ms, detected: mode === 'Auto-detect' ? 'Numeric (seconds)' : mode };
    }

    if (mode !== 'Auto-detect') {
      throw new Error(`Enter a plain number for "${mode}", or switch to "Auto-detect" for formatted durations.`);
    }

    // ISO 8601 duration: optional sign + P[nW][nD][T[nH][nM][nS]]
    if (/^[+-]?P/i.test(text)) {
      if (/^[+-]?P[^T]*[YM]/i.test(text)) {
        throw new Error('ISO years/months have variable lengths; use weeks (W), days (D), hours (H), minutes (M), and seconds (S).');
      }
      const m = /^([+-])?P(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(text);
      if (!m || (!m[2] && !m[3] && !m[4] && !m[5] && !m[6])) {
        throw new Error('Invalid ISO 8601 duration. Try PT1H30M or P2DT4H30M.');
      }
      const sign = m[1] === '-' ? -1 : 1;
      const ms = sign * (
        (Number(m[2] || 0) * 604800000) +
        (Number(m[3] || 0) * 86400000) +
        (Number(m[4] || 0) * 3600000) +
        (Number(m[5] || 0) * 60000) +
        (Number(m[6] || 0) * 1000)
      );
      if (!Number.isFinite(ms) || Math.abs(ms) > MAX_TOTAL_MS) throw new Error('Duration exceeds the supported range.');
      return { ms: Object.is(ms, -0) ? 0 : ms, detected: 'ISO 8601 duration' };
    }

    // Clock format: [+-]HH:MM:SS(.sss) or [+-]MM:SS(.sss)
    const clock = /^([+-])?(\d+):(\d{1,2})(?::(\d{1,2}(?:\.\d+)?))?$/.exec(text);
    if (clock) {
      const sign = clock[1] === '-' ? -1 : 1;
      let hours = 0, minutes = 0, seconds = 0;
      if (clock[4] !== undefined) {
        hours = Number(clock[2]);
        minutes = Number(clock[3]);
        seconds = Number(clock[4]);
      } else {
        minutes = Number(clock[2]);
        seconds = Number(clock[3]);
      }
      if (minutes >= 60 || seconds >= 60) {
        throw new Error('Minutes and seconds in clock format must be below 60.');
      }
      const ms = sign * ((hours * 3600 + minutes * 60 + seconds) * 1000);
      if (!Number.isFinite(ms) || Math.abs(ms) > MAX_TOTAL_MS) throw new Error('Duration exceeds the supported range.');
      return { ms: Object.is(ms, -0) ? 0 : ms, detected: 'Clock format' };
    }

    // Human compound duration: e.g. "2d 4h 30m 15s" or "-500ms"
    let sign = 1;
    let body = text;
    if (body[0] === '-') { sign = -1; body = body.slice(1).trim(); }
    else if (body[0] === '+') { body = body.slice(1).trim(); }

    const partRe = /(\d+(?:\.\d+)?)\s*([a-zA-Z]+)/g;
    let totalMs = 0;
    let matchedLen = 0;
    let match;
    while ((match = partRe.exec(body)) !== null) {
      const gap = body.slice(matchedLen, match.index);
      if (!/^[\s,]*$/.test(gap)) {
        throw new Error(`Unrecognized duration token "${gap.trim()}". Use units like w, d, h, m, s, ms.`);
      }
      const unit = match[2].toLowerCase();
      const factor = UNIT_MS[unit];
      if (!factor) {
        throw new Error(`Unsupported unit "${match[2]}". Use w, d, h, m, s, or ms.`);
      }
      totalMs += Number(match[1]) * factor;
      matchedLen = match.index + match[0].length;
    }
    if (matchedLen === 0 || !/^[\s,]*$/.test(body.slice(matchedLen))) {
      throw new Error('Could not parse duration. Try 9000, 01:30:00, 2d 4h 30m, or PT1H30M.');
    }
    const ms = sign * totalMs;
    if (!Number.isFinite(ms) || Math.abs(ms) > MAX_TOTAL_MS) throw new Error('Duration exceeds the supported range.');
    return { ms: Object.is(ms, -0) ? 0 : ms, detected: 'Human duration' };
  }

  function breakdownMs(ms) {
    const neg = ms < 0;
    const absMs = Math.abs(ms);
    const wholeMs = Math.round(absMs);
    const days = Math.floor(wholeMs / 86400000);
    let rem = wholeMs % 86400000;
    const hours = Math.floor(rem / 3600000);
    rem %= 3600000;
    const minutes = Math.floor(rem / 60000);
    rem %= 60000;
    const seconds = Math.floor(rem / 1000);
    const millis = rem % 1000;

    const sign = neg && wholeMs > 0 ? '-' : '';
    const humanParts = [];
    if (days) humanParts.push(`${days}d`);
    if (hours) humanParts.push(`${hours}h`);
    if (minutes) humanParts.push(`${minutes}m`);
    if (seconds) humanParts.push(`${seconds}s`);
    if (millis) humanParts.push(`${millis}ms`);
    const human = sign + (humanParts.length ? humanParts.join(' ') : '0s');

    const totalHours = Math.floor(wholeMs / 3600000);
    const frac = millis ? '.' + String(millis).padStart(3, '0').replace(/0+$/, '') : '';
    const clock = `${sign}${String(totalHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}${frac}`;

    let iso = `${sign}P`;
    if (days) iso += `${days}D`;
    const tParts = [];
    if (hours) tParts.push(`${hours}H`);
    if (minutes) tParts.push(`${minutes}M`);
    if (seconds || millis || (!days && !hours && !minutes)) {
      tParts.push(`${seconds}${frac}S`);
    }
    if (tParts.length) iso += 'T' + tParts.join('');

    return { human, clock, iso };
  }

  function convertDuration(input, mode = 'Auto-detect') {
    const { ms, detected } = parseToMs(input, mode);
    const { human, clock, iso } = breakdownMs(ms);
    return [
      `Detected:       ${detected}`,
      `Human readable: ${human}`,
      `Clock:          ${clock}`,
      `ISO 8601:       ${iso}`,
      `Milliseconds:   ${cleanNum(ms)}`,
      `Seconds:        ${cleanNum(ms / 1000)}`,
      `Minutes:        ${cleanNum(ms / 60000)}`,
      `Hours:          ${cleanNum(ms / 3600000)}`,
      `Days:           ${cleanNum(ms / 86400000)}`,
      `Weeks:          ${cleanNum(ms / 604800000)}`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    parseToMs,
    breakdownMs,
    convertDuration,
    panelConfig: {
      sample: '2d 4h 30m 15s',
      modes: ['Auto-detect', 'From seconds', 'From milliseconds', 'From minutes', 'From hours'],
      code: true,
      placeholder: 'e.g. 9000, 01:30:45, 2d 4h 30m, or PT1H30M…',
      limitText: 'Up to 4,096 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: convertDuration
    }
  };
}));
