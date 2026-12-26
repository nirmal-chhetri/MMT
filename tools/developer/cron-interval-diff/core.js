(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cron-interval-diff"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseF(str, min, max) {
    const set = new Set();
    for (const part of str.split(',')) {
      const [rng, st] = part.split('/');
      const step = st !== undefined ? Number(st) : 1;
      if (!Number.isInteger(step) || step < 1) throw new Error(`Invalid step "${part}".`);
      let lo, hi;
      if (rng === '*') { lo = min; hi = max; } else if (rng.includes('-')) { [lo, hi] = rng.split('-').map(Number); } else { lo = hi = Number(rng); }
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) throw new Error(`Invalid field "${part}".`);
      for (let v = lo; v <= hi; v += step) set.add(v === 7 && max === 7 ? 0 : v);
    }
    return set;
  }
  function analyzeCronInterval(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const fields = input.trim().split(/\s+/);
    if (fields.length !== 5) throw new Error('Enter a 5-field cron expression (min hour dom month dow).');
    const mins = parseF(fields[0],0,59), hrs = parseF(fields[1],0,23), doms = parseF(fields[2],1,31), mos = parseF(fields[3],1,12), dows = parseF(fields[4],0,7);
    const hits = [], start = Date.UTC(2026, 0, 1, 0, 0);
    for (let m = 0; m < 10080; m++) {
      const d = new Date(start + m * 60000);
      if (mos.has(d.getUTCMonth()+1) && doms.has(d.getUTCDate()) && dows.has(d.getUTCDay()) && hrs.has(d.getUTCHours()) && mins.has(d.getUTCMinutes())) hits.push(m);
    }
    if (hits.length < 2) return { expression: fields.join(' '), runsIn7Days: hits.length, minGapMin: null, maxGapMin: null, avgGapMin: null };
    let minG = Infinity, maxG = 0, sum = 0;
    for (let i = 1; i < hits.length; i++) { const g = hits[i] - hits[i - 1]; if (g < minG) minG = g; if (g > maxG) maxG = g; sum += g; }
    return { expression: fields.join(' '), runsIn7Days: hits.length, minGapMin: minG, maxGapMin: maxG, avgGapMin: Number((sum / (hits.length - 1)).toFixed(2)) };
  }
  function run(input, mode = 'Summary') {
    const r = analyzeCronInterval(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Cron        : ${r.expression}`, `Runs / 7d   : ${r.runsIn7Days}`, `Min / Max   : ${r.minGapMin ?? '—'} min / ${r.maxGapMin ?? '—'} min`, `Average gap : ${r.avgGapMin ?? '—'} min`].join('\n');
  }
  return { MAX_INPUT_BYTES, analyzeCronInterval, run, panelConfig: { sample: '*/15 9-17 * * 1-5', modes: ['Summary', 'JSON'], code: true, placeholder: '5-field cron expression (e.g., */15 * * * *)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
