(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['statistics'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const MAX_ITEMS = 50000;
  const encoder = new TextEncoder();

  const cleanZero = n => (n === 0 ? 0 : n);
  const fmt = n => (n === null ? 'N/A (need >= 2 values)' : String(Number(cleanZero(n).toPrecision(12))));

  function parseNumbers(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 200,000 byte limit.');
    }
    const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
    if (!tokens.length) throw new Error('Enter numbers separated by commas, spaces, or newlines.');
    if (tokens.length > MAX_ITEMS) {
      throw new Error(`Enter at most ${MAX_ITEMS.toLocaleString()} numbers.`);
    }
    const nums = [];
    for (const tok of tokens) {
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(tok)) {
        throw new Error(`Invalid number "${tok}".`);
      }
      const n = Number(tok);
      if (!Number.isFinite(n)) throw new Error(`Number "${tok}" is out of finite range.`);
      nums.push(cleanZero(n));
    }
    return nums;
  }

  function quantile(sorted, p) {
    const pos = (sorted.length - 1) * p;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    const frac = pos - lo;
    return sorted[lo] + (sorted[hi] - sorted[lo]) * frac;
  }

  function computeStatistics(input) {
    const nums = Array.isArray(input) ? input.map(Number) : parseNumbers(input);
    if (!nums.length) throw new Error('Enter at least one number.');
    if (nums.some(n => !Number.isFinite(n))) throw new Error('All values must be finite numbers.');

    const n = nums.length;
    const sorted = [...nums].sort((a, b) => a - b);
    let sum = 0;
    for (const v of nums) sum += v;
    if (!Number.isFinite(sum)) throw new Error('Sum overflowed finite bounds.');

    const mean = sum / n;
    const median = quantile(sorted, 0.5);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const min = sorted[0];
    const max = sorted[n - 1];
    const range = max - min;

    // Two-pass centered sum of squares for numerical stability
    let ss = 0;
    for (const v of nums) {
      const d = v - mean;
      ss += d * d;
    }
    if (!Number.isFinite(ss)) throw new Error('Variance overflowed finite bounds.');
    const popVariance = ss / n;
    const popStdDev = Math.sqrt(popVariance);
    const sampleVariance = n > 1 ? ss / (n - 1) : null;
    const sampleStdDev = sampleVariance !== null ? Math.sqrt(sampleVariance) : null;

    // Modes (values with max frequency > 1)
    const freq = new Map();
    let maxFreq = 0;
    for (const v of sorted) {
      const c = (freq.get(v) || 0) + 1;
      freq.set(v, c);
      if (c > maxFreq) maxFreq = c;
    }
    const modes = maxFreq > 1
      ? [...freq.entries()].filter(([, c]) => c === maxFreq).map(([v]) => cleanZero(v))
      : [];

    return {
      count: n,
      sum: cleanZero(sum),
      mean: cleanZero(mean),
      median: cleanZero(median),
      modes,
      modeFrequency: maxFreq > 1 ? maxFreq : 0,
      min: cleanZero(min),
      max: cleanZero(max),
      range: cleanZero(range),
      q1: cleanZero(q1),
      q3: cleanZero(q3),
      iqr: cleanZero(iqr),
      popVariance: cleanZero(popVariance),
      popStdDev: cleanZero(popStdDev),
      sampleVariance: sampleVariance === null ? null : cleanZero(sampleVariance),
      sampleStdDev: sampleStdDev === null ? null : cleanZero(sampleStdDev)
    };
  }

  function formatStatistics(input, mode = 'Summary') {
    const r = computeStatistics(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const modeText = r.modes.length ? `${r.modes.join(', ')} (appears ${r.modeFrequency}×)` : 'None (all unique)';
    return [
      `Count             : ${r.count.toLocaleString()}`,
      `Sum               : ${fmt(r.sum)}`,
      `Mean (Average)    : ${fmt(r.mean)}`,
      `Median            : ${fmt(r.median)}`,
      `Mode              : ${modeText}`,
      `Min / Max         : ${fmt(r.min)} / ${fmt(r.max)}`,
      `Range             : ${fmt(r.range)}`,
      `Q1 / Q3 (IQR)     : ${fmt(r.q1)} / ${fmt(r.q3)} (IQR: ${fmt(r.iqr)})`,
      `Pop. Variance     : ${fmt(r.popVariance)}`,
      `Pop. Std Dev (σ)  : ${fmt(r.popStdDev)}`,
      `Sample Variance   : ${fmt(r.sampleVariance)}`,
      `Sample Std Dev (s): ${fmt(r.sampleStdDev)}`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    MAX_ITEMS,
    parseNumbers,
    computeStatistics,
    formatStatistics,
    panelConfig: {
      sample: '12, 15, 18, 22, 22, 27, 30, 35',
      modes: ['Summary', 'JSON'],
      code: true,
      placeholder: 'Enter numbers separated by commas, spaces, or newlines…',
      limitText: 'Up to 200,000 bytes (50,000 numbers)',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatStatistics
    }
  };
}));
