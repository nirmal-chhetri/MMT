(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["unix-to-local"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function unixToOffset(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\s]+/).filter(Boolean);
    if (!parts.length || !/^[+-]?\d+$/.test(parts[0])) throw new Error('Enter "unixSeconds[, UTC±HH:MM]" (e.g., 1700000000, UTC+05:30).');
    const raw = Number(parts[0]), ms = Math.abs(raw) >= 1e12 ? raw : raw * 1000;
    if (!Number.isSafeInteger(ms) || Math.abs(ms) > 8.64e15) throw new Error('Timestamp out of Date range.');
    const offStr = parts[1] || 'UTC+00:00';
    const om = /^(?:UTC|GMT)?([+-])(\d{1,2})(?::?(\d{2}))?$/i.exec(offStr);
    if (!om) throw new Error('Offset must look like UTC+05:30 or -04:00.');
    const oh = +om[2], omn = om[3] ? +om[3] : 0;
    if (oh > 14 || omn > 59) throw new Error('Offset out of range (-12:00 to +14:00).');
    const sign = om[1] === '-' ? -1 : 1, offMin = sign * (oh * 60 + omn);
    const shifted = new Date(ms + offMin * 60000);
    const lbl = `${om[1]}${String(oh).padStart(2,'0')}:${String(omn).padStart(2,'0')}`;
    const localIso = shifted.toISOString().replace('Z', lbl);
    return { unixSeconds: Math.floor(ms / 1000), offset: 'UTC' + lbl, localIso, utcIso: new Date(ms).toISOString() };
  }
  function run(input, mode = 'Summary') { const r = unixToOffset(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `Local (${r.offset}): ${r.localIso}\nUTC ISO          : ${r.utcIso}\nUnix seconds     : ${r.unixSeconds}`; }
  return { MAX_INPUT_BYTES, unixToOffset, run, panelConfig: { sample: '1700000000, UTC+05:30', modes: ['Summary', 'JSON'], code: true, placeholder: 'unixSeconds[, UTC+05:30]…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
