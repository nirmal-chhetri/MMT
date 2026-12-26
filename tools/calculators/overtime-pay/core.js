(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["overtime-pay"] = factory();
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

  function calculate(input, mode = '1.5× Time-and-a-Half') {
    const t = checkStr(input, 'Enter "hourlyRate, regularHours, overtimeHours" (e.g., 25, 40, 8).');
    const nums = parseNums(t, 3, 4, 'Enter 3 or 4 values: "hourlyRate, regularHours, overtimeHours" (optional multiplier).');
    const [rate, regHrs, otHrs] = nums;
    const mult = nums.length === 4 ? nums[3] : (mode === '2.0× Double Time' ? 2 : 1.5);
    if (rate < 0 || regHrs < 0 || otHrs < 0 || mult <= 0 || mult > 10) {
      throw new Error('Rate and hours must be >= 0 and multiplier in (0, 10].');
    }
    const regularPay = cz(rate * regHrs);
    const overtimeRate = cz(rate * mult);
    const overtimePay = cz(overtimeRate * otHrs);
    const totalPay = cz(regularPay + overtimePay);
    const totalHours = cz(regHrs + otHrs);
    const blendedRate = totalHours > 0 ? cz(totalPay / totalHours) : 0;
    return { rate, regHrs, otHrs, multiplier: mult, regularPay, overtimeRate, overtimePay, totalPay, totalHours, blendedRate };
  }
  function format(input, mode = '1.5× Time-and-a-Half') {
    const r = calculate(input, mode);
    return [
      'Regular pay      : ' + fm(r.regularPay) + ' (' + fmt(r.regHrs, 2) + ' h @ ' + fm(r.rate) + ')',
      'Overtime pay     : ' + fm(r.overtimePay) + ' (' + fmt(r.otHrs, 2) + ' h @ ' + fm(r.overtimeRate) + ', ' + r.multiplier + '×)',
      'Total hours      : ' + fmt(r.totalHours, 2) + ' h',
      'Total gross pay  : ' + fm(r.totalPay),
      'Blended rate/hr  : ' + fm(r.blendedRate)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "25, 40, 8",
      modes: ["1.5× Time-and-a-Half","2.0× Double Time"],
      code: true,
      placeholder: "Enter \"hourlyRate, regularHours, overtimeHours\" (optional 4th: multiplier)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
