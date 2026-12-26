(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pomodoro-schedule"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const fmtHm = m => `${String(Math.floor(m / 60) % 24).padStart(2,'0')}:${String(m % 60).padStart(2,'0')}`;
  function buildPomodoro(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[,\s]+/).filter(Boolean) : ['09:00','4','25','5','15'];
    const tm = /^(\d{1,2}):(\d{2})$/.exec(parts[0] || '');
    if (!tm || +tm[1] > 23 || +tm[2] > 59) throw new Error('First value must be start time HH:MM (00:00–23:59).');
    const startMin = +tm[1] * 60 + +tm[2];
    const sessions = parts[1] !== undefined ? Number(parts[1]) : 4;
    const focus = parts[2] !== undefined ? Number(parts[2]) : 25;
    const shortB = parts[3] !== undefined ? Number(parts[3]) : 5;
    const longB = parts[4] !== undefined ? Number(parts[4]) : 15;
    if (!Number.isInteger(sessions) || sessions < 1 || sessions > 16) throw new Error('Sessions must be 1–16.');
    if (!Number.isInteger(focus) || focus < 5 || focus > 120) throw new Error('Focus length must be 5–120 minutes.');
    if (!Number.isInteger(shortB) || shortB < 1 || shortB > 60 || !Number.isInteger(longB) || longB < 1 || longB > 90) throw new Error('Break durations out of range.');
    let cur = startMin, totalFocus = 0, totalBreak = 0;
    const blocks = [];
    for (let i = 1; i <= sessions; i++) {
      blocks.push({ label: `Focus #${i}`, start: fmtHm(cur), end: fmtHm(cur + focus), minutes: focus });
      cur += focus; totalFocus += focus;
      if (i < sessions) {
        const isLong = i % 4 === 0;
        const brk = isLong ? longB : shortB;
        blocks.push({ label: isLong ? 'Long break' : 'Short break', start: fmtHm(cur), end: fmtHm(cur + brk), minutes: brk });
        cur += brk; totalBreak += brk;
      }
    }
    return { start: fmtHm(startMin), end: fmtHm(cur), sessions, totalFocusMinutes: totalFocus, totalBreakMinutes: totalBreak, totalMinutes: totalFocus + totalBreak, blocks };
  }
  function run(input, mode = 'Schedule') {
    const r = buildPomodoro(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      ...r.blocks.map(b => `${b.start}–${b.end}  ${b.label.padEnd(12)} (${b.minutes}m)`),
      '',
      `Summary: ${r.start} → ${r.end} · ${r.totalFocusMinutes}m focus + ${r.totalBreakMinutes}m breaks (${r.totalMinutes}m total)`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, buildPomodoro, run, panelConfig: {
    sample: '09:00, 4, 25, 5, 15', modes: ['Schedule', 'JSON'], code: true,
    placeholder: 'startHH:MM, sessions (1-16), focusMin, shortBreak, longBreak…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
