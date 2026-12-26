(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cron-next-utc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseField(str, min, max) {
    const set = new Set();
    for (const part of str.split(',')) {
      const [rng, stepStr] = part.split('/');
      const step = stepStr !== undefined ? Number(stepStr) : 1;
      if (!Number.isInteger(step) || step < 1) throw new Error(`Invalid step in "${part}".`);
      let lo, hi;
      if (rng === '*') { lo = min; hi = max; }
      else if (rng.includes('-')) { [lo, hi] = rng.split('-').map(Number); }
      else { lo = hi = Number(rng); }
      if (!Number.isInteger(lo) || !Number.isInteger(hi) || lo < min || hi > max || lo > hi) throw new Error(`Out-of-range cron value "${part}" (${min}–${max}).`);
      for (let v = lo; v <= hi; v += step) set.add(v === 7 && max === 7 ? 0 : v);
    }
    return set;
  }
  function nextCronRuns(input, count = 10) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const lines = input.trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter a 5-field cron expression (e.g., "*/15 9-17 * * 1-5").');
    const fields = lines[0].split(/\s+/);
    if (fields.length !== 5) throw new Error('Cron expression must have exactly 5 fields: min hour dom month dow.');
    const mins = parseField(fields[0],0,59), hrs = parseField(fields[1],0,23), doms = parseField(fields[2],1,31), mos = parseField(fields[3],1,12), dows = parseField(fields[4],0,7);
    const startMs = lines[1] ? Date.parse(lines[1]) : Date.now();
    if (!Number.isFinite(startMs)) throw new Error('Invalid reference UTC timestamp on line 2.');
    let t = Math.floor(startMs / 60000) * 60000 + 60000;
    const runs = [], limit = 525600; // scan up to 1 year of minutes
    for (let step = 0; step < limit && runs.length < count; step++, t += 60000) {
      const d = new Date(t);
      if (!mos.has(d.getUTCMonth() + 1) || !doms.has(d.getUTCDate()) || !dows.has(d.getUTCDay()) || !hrs.has(d.getUTCHours()) || !mins.has(d.getUTCMinutes())) continue;
      runs.push(d.toISOString().slice(0, 16) + ':00Z');
    }
    if (!runs.length) throw new Error('No matching UTC run found within 1 year.');
    return { expression: lines[0], runs };
  }
  function run(input, mode = 'Next 10 UTC') {
    const r = nextCronRuns(input, 10);
    return mode === 'JSON' ? JSON.stringify(r, null, 2) : [`Cron: ${r.expression}`, '', ...r.runs.map((x, i) => `#${String(i+1).padStart(2)}  ${x}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, nextCronRuns, run, panelConfig: { sample: '0 9 * * 1-5\n2026-06-15T00:00:00Z', modes: ['Next 10 UTC', 'JSON'], code: true, placeholder: 'Line 1: 5-field cron\nLine 2 (optional): start ISO UTC…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
