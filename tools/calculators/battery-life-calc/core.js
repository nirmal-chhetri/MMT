(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["battery-life-calc"] = factory();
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

  function calculate(input, mode = 'mAh & mA Load') {
    const t = checkStr(input, 'Enter "capacity, load" (optional 3rd: efficiency%), e.g., 2500, 125, 85%.');
    const [capacity, load, effPct = 85] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "capacity, load" (optional efficiency%).');
    if (capacity <= 0 || load <= 0 || effPct <= 0 || effPct > 100) {
      throw new Error('Capacity and load must be > 0 and efficiency in (0%, 100%].');
    }
    const idealHours = cz(capacity / load);
    const effectiveHours = cz(idealHours * (effPct / 100));
    const days = cz(effectiveHours / 24);
    return { mode, capacity, load, effPct, idealHours, effectiveHours, days, minutes: cz(effectiveHours * 60) };
  }
  function format(input, mode = 'mAh & mA Load') {
    const r = calculate(input, mode);
    const uCap = mode.startsWith('Wh') ? 'Wh' : 'mAh';
    const uLoad = mode.startsWith('Wh') ? 'W' : 'mA';
    return [
      'Capacity / Load  : ' + fmt(r.capacity, 2) + ' ' + uCap + ' / ' + fmt(r.load, 4) + ' ' + uLoad,
      'Efficiency       : ' + fmt(r.effPct, 2) + '%',
      'Estimated runtime: ' + fmt(r.effectiveHours, 4) + ' hours (' + fmt(r.days, 3) + ' days)',
      'Ideal (100% eff) : ' + fmt(r.idealHours, 4) + ' hours'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2500, 125, 85%",
      modes: ["mAh & mA Load","Wh & Watts Load"],
      code: true,
      placeholder: "Enter \"capacity, load\" (optional 3rd: efficiency%, default 85%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
