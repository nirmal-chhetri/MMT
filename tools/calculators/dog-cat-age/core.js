(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dog-cat-age"] = factory();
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

  function calculate(input, mode = 'Dog (Medium 21–50 lb)') {
    const t = checkStr(input, 'Enter pet age in years (e.g., 5).');
    const [age] = parseNums(t, 1, 1, 'Enter a single pet age in years (e.g., 5).');
    if (age <= 0 || age > 40) throw new Error('Pet age must be between 0 and 40 years.');
    const isCat = mode === 'Cat';
    const rateAfter2 = isCat ? 4 : mode.includes('Small') ? 4 : mode.includes('Large') ? 6 : 5;
    let humanYears;
    if (age <= 1) humanYears = age * 15;
    else if (age <= 2) humanYears = 15 + (age - 1) * 9;
    else humanYears = 24 + (age - 2) * rateAfter2;
    const epigeneticDog = !isCat && age >= 1 ? cz(16 * Math.log(age) + 31) : null;
    const lifeStage = humanYears < 15 ? 'Juvenile / Puppy / Kitten' : humanYears < 28 ? 'Young adult' : humanYears < 56 ? 'Mature adult' : 'Senior';
    return { mode, petAgeYears: age, humanYears: cz(humanYears), epigeneticDogYears: epigeneticDog, lifeStage };
  }
  function format(input, mode = 'Dog (Medium 21–50 lb)') {
    const r = calculate(input, mode);
    const lines = [
      'Pet profile      : ' + r.mode + ' (' + fmt(r.petAgeYears, 2) + ' yrs)',
      'Human years AVMA : ' + fmt(r.humanYears, 1) + ' years',
      'Life stage       : ' + r.lifeStage
    ];
    if (r.epigeneticDogYears !== null) {
      lines.push('DNA epigenetic   : ' + fmt(r.epigeneticDogYears, 1) + ' years (16 ln(age) + 31)');
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "5",
      modes: ["Dog (Medium 21–50 lb)","Dog (Small <20 lb)","Dog (Large 50+ lb)","Cat"],
      code: true,
      placeholder: "Enter pet age in years (e.g., 5 or 1.5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
