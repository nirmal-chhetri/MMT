(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sleep-bedtime-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const fmtHm = m => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2,'0')}:${String(x % 60).padStart(2,'0')}`; };
  function planBedtimes(input, mode = 'Wake-up → Bedtimes') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\s]+/).filter(Boolean);
    const tm = /^(\d{1,2}):(\d{2})$/.exec(parts[0] || '');
    if (!tm || +tm[1] > 23 || +tm[2] > 59) throw new Error('Enter time as HH:MM (00:00–23:59), optional ", latencyMin" (default 15).');
    const baseMin = +tm[1] * 60 + +tm[2], latency = parts[1] !== undefined ? Number(parts[1]) : 15;
    if (!Number.isInteger(latency) || latency < 0 || latency > 90) throw new Error('Fall-asleep buffer must be 0–90 minutes.');
    const forward = mode === 'Bedtime → Wake-up times';
    const options = [6, 5, 4, 3].map(c => {
      const sleepMin = c * 90;
      const t = forward ? baseMin + latency + sleepMin : baseMin - latency - sleepMin;
      return { cycles: c, sleepHours: Number((sleepMin / 60).toFixed(1)), time: fmtHm(t), recommended: c === 5 || c === 6 };
    });
    return { mode, inputTime: fmtHm(baseMin), fallAsleepMinutes: latency, options };
  }
  function run(input, mode = 'Wake-up → Bedtimes') {
    const r = planBedtimes(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`${r.mode} (base ${r.inputTime}, ${r.fallAsleepMinutes}m fall-asleep buffer):`, '', ...r.options.map(o => `  ${o.time}  —  ${o.cycles} cycles (${o.sleepHours}h sleep)${o.recommended ? '  ★ recommended' : ''}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, planBedtimes, run, panelConfig: { sample: '06:30, 15', modes: ['Wake-up → Bedtimes', 'Bedtime → Wake-up times', 'JSON'], code: true, placeholder: 'HH:MM[, fallAsleepMin] (e.g., 06:30, 15)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
