(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["meeting-overlap-utc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const fmtHm = m => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2,'0')}:${String(x % 60).padStart(2,'0')}`; };
  function parseOffsetMin(tok) {
    const m = /^(?:UTC|GMT)?([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(tok.trim());
    if (!m) throw new Error(`Invalid UTC offset "${tok}". Use e.g. UTC-5, UTC+0, UTC+5:30.`);
    const h = Number(m[2]), mn = m[3] ? Number(m[3]) : 0;
    if (h > 14 || mn > 59 || (h === 14 && mn > 0)) throw new Error(`UTC offset "${tok}" out of range (-12:00 to +14:00).`);
    const total = (m[1] === '-' ? -1 : 1) * (h * 60 + mn);
    if (total < -720) throw new Error(`UTC offset "${tok}" below UTC-12:00.`);
    return { label: `UTC${m[1]}${String(h).padStart(2,'0')}:${String(mn).padStart(2,'0')}`, offsetMin: total };
  }
  function findOverlap(input, workStart = 540, workEnd = 1020) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const tokens = input.trim().split(/[,;\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (tokens.length < 2 || tokens.length > 6) throw new Error('Provide 2 to 6 UTC offsets (e.g., UTC-5, UTC+0, UTC+5:30).');
    const zones = tokens.map(parseOffsetMin);
    // Check each 15-minute slot in a 24h UTC day (0..95)
    const slots = [];
    for (let u = 0; u < 1440; u += 15) {
      const ok = zones.every(z => {
        const local = ((u + z.offsetMin) % 1440 + 1440) % 1440;
        return local >= workStart && local < workEnd;
      });
      slots.push(ok);
    }
    const windows = [];
    let i = 0;
    while (i < slots.length) {
      if (!slots[i]) { i++; continue; }
      const start = i * 15;
      while (i < slots.length && slots[i]) i++;
      const end = i * 15;
      windows.push({
        utcWindow: `${fmtHm(start)}–${fmtHm(end)} UTC`,
        durationMinutes: end - start,
        localWindows: zones.map(z => ({ zone: z.label, window: `${fmtHm(start + z.offsetMin)}–${fmtHm(end + z.offsetMin)}` }))
      });
    }
    const totalOverlapMinutes = windows.reduce((a, w) => a + w.durationMinutes, 0);
    return { workHoursLocal: `${fmtHm(workStart)}–${fmtHm(workEnd)}`, zones: zones.map(z => z.label), totalOverlapMinutes, windows };
  }
  function run(input, mode = '09:00–17:00 local') {
    const r = mode === '08:00–18:00 extended' ? findOverlap(input, 480, 1080) : findOverlap(input, 540, 1020);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    if (!r.windows.length) return `No overlapping ${r.workHoursLocal} working hours across: ${r.zones.join(', ')}.`;
    const out = [`Working window: ${r.workHoursLocal} local · Total overlap: ${(r.totalOverlapMinutes / 60).toFixed(2)}h`, ''];
    for (const w of r.windows) {
      out.push(`UTC overlap: ${w.utcWindow} (${w.durationMinutes} min)`);
      w.localWindows.forEach(l => out.push(`  ${l.zone}: ${l.window}`));
    }
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, findOverlap, run, panelConfig: {
    sample: 'UTC-5, UTC+0, UTC+1', modes: ['09:00–17:00 local', '08:00–18:00 extended', 'JSON'], code: true,
    placeholder: '2–6 UTC offsets (e.g., UTC-8, UTC-5, UTC+0, UTC+5:30)…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
