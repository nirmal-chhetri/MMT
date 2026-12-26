(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["epoch-ms-diff"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function parseTs(raw) {
    const s = raw.trim();
    if (/^[+-]?\d+$/.test(s)) { const n = Number(s); return Math.abs(n) >= 1e12 ? n : n * 1000; }
    const p = Date.parse(s);
    if (!Number.isFinite(p)) throw new Error(`Invalid timestamp "${s}".`);
    return p;
  }
  function diffTimestamps(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const parts = input.trim().split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter two timestamps (Unix ms/s or ISO-8601) separated by comma or newline.');
    const a = parseTs(parts[0]), b = parseTs(parts[1]), diffMs = norm0(b - a), abs = Math.abs(diffMs);
    const d = Math.floor(abs / 86400000), h = Math.floor((abs % 86400000) / 3600000), m = Math.floor((abs % 3600000) / 60000), s = Math.floor((abs % 60000) / 1000), ms = abs % 1000;
    return { startMs: a, endMs: b, diffMs, diffSeconds: norm0(Number((diffMs / 1000).toFixed(3))), human: `${diffMs < 0 ? '-' : ''}${d ? d + 'd ' : ''}${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(3,'0')}` };
  }
  function run(input, mode = 'Summary') { const r = diffTimestamps(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `Delta ms : ${r.diffMs.toLocaleString()} ms\nDelta sec: ${r.diffSeconds} s\nClock    : ${r.human}`; }
  return { MAX_INPUT_BYTES, diffTimestamps, run, panelConfig: { sample: '1700000000000\n1700003661250', modes: ['Summary', 'JSON'], code: true, placeholder: 'Two Unix ms/sec or ISO-8601 timestamps…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
