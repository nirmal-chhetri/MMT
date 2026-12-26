(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sleep-cycle-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 6) => {
    const c = cz(n);
    if (c === 0) return '0';
    const a = Math.abs(c);
    if (a >= 1e12 || a < 1e-6) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(d))));
  };
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);
  function checkStr(input, emptyMsg) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error(emptyMsg);
    return t;
  }
  function parseNumToken(raw) {
    const s = raw
      .replace(/^[a-zA-Z0-9 _/()-]*[:=]\s*/, '')
      .replace(/^[$€£¥]/, '')
      .replace(/(?:%|years?|yrs?|months?|mo|days?|hrs?|hours?|mins?|secs?|km|cm|mm|ft|in|kg|lb|lbs|kw|hz|khz|mhz|ghz|deg|°|rad|oz|w|m|s|g)$/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error('Invalid number: "' + raw + '".');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter finite numbers.');
    return cz(v);
  }
  function parseNums(t, min, max, usage) {
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < min || parts.length > max) throw new Error(usage);
    return parts.map(parseNumToken);
  }

  function parseTime(raw) {
    const m = /^(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/i.exec(raw.trim());
    if (!m) throw new Error('Enter time as HH:MM or H:MM AM/PM (e.g., 07:00 or 10:30 PM).');
    let h = Number(m[1]), min = Number(m[2]);
    const ap = m[3] ? m[3].toLowerCase() : null;
    if (min < 0 || min > 59) throw new Error('Minutes must be between 00 and 59.');
    if (ap) {
      if (h < 1 || h > 12) throw new Error('12-hour clock hour must be 1–12.');
      if (ap === 'am') h = h === 12 ? 0 : h;
      else h = h === 12 ? 12 : h + 12;
    } else if (h < 0 || h > 23) {
      throw new Error('24-hour clock hour must be 0–23.');
    }
    return h * 60 + min;
  }
  function fmtTime(totalMins) {
    const m = ((totalMins % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60), min = m % 60;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const ap = h24 < 12 ? 'AM' : 'PM';
    const pad = n => String(n).padStart(2, '0');
    return pad(h24) + ':' + pad(min) + ' (' + h12 + ':' + pad(min) + ' ' + ap + ')';
  }
  function calculate(input, mode = 'Wake-up Time → Bedtimes') {
    const t = checkStr(input, 'Enter time as "07:00" or "10:30 PM" (optional 2nd: fall-asleep mins).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 1 || parts.length > 2) throw new Error('Enter "HH:MM" or "HH:MM, fallAsleepMins".');
    const baseMins = parseTime(parts[0]);
    const latency = parts.length === 2 ? parseNumToken(parts[1]) : 15;
    if (latency < 0 || latency > 180) throw new Error('Fall-asleep time must be between 0 and 180 minutes.');
    const dir = mode === 'Bedtime → Wake-up Times' ? 1 : -1;
    const cycles = [6, 5, 4, 3].map(c => {
      const sleepMins = c * 90;
      const targetMins = ((baseMins + dir * (sleepMins + latency)) % 1440 + 1440) % 1440;
      return { cycles: c, sleepHours: c * 1.5, minutes: targetMins, formatted: fmtTime(targetMins) };
    });
    return { mode, baseMinutes: baseMins, baseFormatted: fmtTime(baseMins), latencyMins: cz(latency), options: cycles };
  }
  function format(input, mode = 'Wake-up Time → Bedtimes') {
    const r = calculate(input, mode);
    const label = mode === 'Bedtime → Wake-up Times' ? 'Bedtime' : 'Wake-up target';
    const lines = [
      label.padEnd(16) + ' : ' + r.baseFormatted + ' (+' + fmt(r.latencyMins, 0) + 'm to fall asleep)',
      ''
    ];
    for (const o of r.options) {
      lines.push(o.cycles + ' cycles (' + o.sleepHours.toFixed(1) + 'h)  : ' + o.formatted);
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "07:00",
      modes: ["Wake-up Time → Bedtimes","Bedtime → Wake-up Times"],
      code: true,
      placeholder: "Enter time as \"07:00\" or \"7:00 AM\" (optional 2nd: fallAsleepMins, default 15)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
