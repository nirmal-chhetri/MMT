(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bpm-to-ms-delay"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const NOTES = [['1/1 (Whole)',4],['1/2 (Half)',2],['1/4 (Quarter)',1],['1/8 (Eighth)',0.5],['1/16 (Sixteenth)',0.25],['1/32',0.125]];
  function calcBpmDelay(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const bpm = Number(input.trim());
    if (!Number.isFinite(bpm) || bpm < 20 || bpm > 400) throw new Error('BPM must be between 20 and 400.');
    const qMs = 60000 / bpm;
    const rows = NOTES.map(([label, beats]) => {
      const straight = Number((qMs * beats).toFixed(2));
      const dotted = Number((straight * 1.5).toFixed(2));
      const triplet = Number((straight * (2 / 3)).toFixed(2));
      return { note: label, straightMs: straight, dottedMs: dotted, tripletMs: triplet, hz: Number((1000 / straight).toFixed(3)) };
    });
    return { bpm, quarterNoteMs: Number(qMs.toFixed(2)), rows };
  }
  function run(input, mode = 'Table') {
    const r = calcBpmDelay(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Tempo: ${r.bpm} BPM (1 beat = ${r.quarterNoteMs} ms)`, '', 'NOTE              STRAIGHT     DOTTED     TRIPLET     LFO HZ', ...r.rows.map(x => `${x.note.padEnd(16)}  ${String(x.straightMs+' ms').padStart(9)}  ${String(x.dottedMs+' ms').padStart(9)}  ${String(x.tripletMs+' ms').padStart(9)}  ${String(x.hz+' Hz').padStart(8)}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, calcBpmDelay, run, panelConfig: { sample: '120', modes: ['Table', 'JSON'], code: true, placeholder: 'Tempo in BPM (20–400, e.g., 120 or 128)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
