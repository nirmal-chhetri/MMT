(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pace-split-table"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const DISTS = [['1 km',1],['1 mile',1.609344],['5K',5],['10K',10],['Half Marathon',21.0975],['Marathon',42.195]];
  const enc = new TextEncoder();
  const fmt = sec => { const a = Math.round(sec), h = Math.floor(a/3600), m = Math.floor((a%3600)/60), s = a%60; return h ? `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}` : `${m}:${String(s).padStart(2,'0')}`; };
  function buildPaceTable(input, mode = 'min/km') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{1,2}):([0-5]\d)$/.exec(input.trim());
    if (!m) throw new Error('Enter pace as MM:SS (e.g., 5:00 for 5:00 min/km or 8:00 min/mi).');
    const paceSec = +m[1] * 60 + +m[2];
    if (paceSec < 120 || paceSec > 1800) throw new Error('Pace must be between 2:00 and 30:00.');
    const secPerKm = mode === 'min/mi' ? paceSec / 1.609344 : paceSec;
    const kmh = Number((3600 / secPerKm).toFixed(2)), mph = Number((kmh / 1.609344).toFixed(2));
    const splits = DISTS.map(([label, km]) => ({ distance: label, km, finishTime: fmt(secPerKm * km) }));
    return { pacePerKm: fmt(secPerKm), pacePerMile: fmt(secPerKm * 1.609344), speedKmh: kmh, speedMph: mph, splits };
  }
  function run(input, mode = 'min/km') {
    const r = buildPaceTable(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Pace: ${r.pacePerKm}/km (${r.pacePerMile}/mi) · Speed: ${r.speedKmh} km/h (${r.speedMph} mph)`, '', ...r.splits.map(s => `${s.distance.padEnd(15)} ${s.finishTime}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, buildPaceTable, run, panelConfig: { sample: '5:00', modes: ['min/km', 'min/mi', 'JSON'], code: true, placeholder: 'Target pace MM:SS (e.g., 5:00 or 8:00)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
