(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["stopwatch-lap-math"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 16384;
  const enc = new TextEncoder();
  function parseLapMs(s) {
    const m = /^(?:(\d+):)?([0-5]?\d):([0-5]?\d(?:\.\d{1,3})?)$/.exec(s.trim());
    if (m) return Math.round(((m[1] ? +m[1] * 3600 : 0) + +m[2] * 60 + +m[3]) * 1000);
    if (/^\d+(?:\.\d{1,3})?$/.test(s.trim())) return Math.round(Number(s.trim()) * 1000);
    throw new Error(`Invalid lap time "${s}". Use MM:SS.ss or seconds.`);
  }
  const fmtMs = ms => { const a = Math.round(ms), m = Math.floor(a / 60000), s = Math.floor((a % 60000) / 1000), rem = a % 1000; return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(rem).padStart(3,'0')}`; };
  function analyzeLaps(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 16,384 byte limit.');
    const lines = input.split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter lap times (e.g., 01:12.40, 01:10.85, 01:14.10).');
    const laps = lines.map(parseLapMs);
    const totalMs = laps.reduce((a, b) => a + b, 0);
    const avgMs = totalMs / laps.length, minMs = Math.min(...laps), maxMs = Math.max(...laps);
    let cum = 0;
    const rows = laps.map((ms, i) => { cum += ms; return { lap: i + 1, split: fmtMs(ms), cumulative: fmtMs(cum), ms }; });
    return { count: laps.length, total: fmtMs(totalMs), average: fmtMs(avgMs), fastest: fmtMs(minMs), slowest: fmtMs(maxMs), rows };
  }
  function run(input, mode = 'Table') {
    const r = analyzeLaps(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Laps: ${r.count} | Total: ${r.total} | Avg: ${r.average} | Best: ${r.fastest} | Slowest: ${r.slowest}`, '', 'LAP  SPLIT      CUMULATIVE', ...r.rows.map(x => `#${String(x.lap).padStart(2)}  ${x.split}  ${x.cumulative}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, analyzeLaps, run, panelConfig: { sample: '01:12.40\n01:10.85\n01:11.90\n01:09.60', modes: ['Table', 'JSON'], code: true, placeholder: 'One lap time per line (MM:SS.ss or seconds)…', limitText: 'Up to 16,384 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
