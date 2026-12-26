(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pace-calculator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const KM_PER_MI = 1.609344;
  const encoder = new TextEncoder();
  const PRESET_KM = Object.assign(Object.create(null), { '5k': 5, '10k': 10, half: 21.0975, 'half marathon': 21.0975, marathon: 42.195 });

  function parseTimeSec(raw) {
    const parts = raw.trim().split(':');
    if (parts.length < 2 || parts.length > 3) throw new Error('Use mm:ss or hh:mm:ss for time (e.g., 50:00 or 1:45:30).');
    const nums = parts.map(p => {
      if (!/^\d+(?:\.\d+)?$/.test(p)) throw new Error('Invalid time segment "' + p + '".');
      return Number(p);
    });
    if (parts.length === 2) return nums[0] * 60 + nums[1];
    return nums[0] * 3600 + nums[1] * 60 + nums[2];
  }

  function fmtTime(sec) {
    const total = Math.round(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = n => String(n).padStart(2, '0');
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : m + ':' + pad(s);
  }

  function calculate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter "distance, time" (e.g., 10 km, 50:00 or marathon, 3:30:00).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 values: "distance, time" (e.g., 10 km, 50:00).');

    const dRaw = parts[0].toLowerCase();
    let km;
    if (PRESET_KM[dRaw] !== undefined) {
      km = PRESET_KM[dRaw];
    } else {
      const dm = /^(\d+(?:\.\d+)?)\s*(km|mi|mile|miles|m)?$/.exec(dRaw);
      if (!dm) throw new Error('Enter distance in km, mi, m, or preset (5k, 10k, half, marathon).');
      const v = Number(dm[1]), u = dm[2] || 'km';
      km = u.startsWith('mi') ? v * KM_PER_MI : u === 'm' ? v / 1000 : v;
    }
    const sec = parseTimeSec(parts[1]);
    if (km <= 0 || sec <= 0) throw new Error('Distance and time must be greater than 0.');
    const secPerKm = sec / km;
    const secPerMi = secPerKm * KM_PER_MI;
    const kmh = km / (sec / 3600);
    return {
      distanceKm: Number(km.toFixed(4)),
      timeSec: sec,
      pacePerKm: fmtTime(secPerKm),
      pacePerMi: fmtTime(secPerMi),
      kmh: Number(kmh.toFixed(2)),
      mph: Number((kmh / KM_PER_MI).toFixed(2)),
      splits: { '5K': fmtTime(secPerKm * 5), '10K': fmtTime(secPerKm * 10), Half: fmtTime(secPerKm * 21.0975), Marathon: fmtTime(secPerKm * 42.195) }
    };
  }

  function format(input) {
    const r = calculate(input);
    return [
      'Pace (/km)       : ' + r.pacePerKm + ' /km',
      'Pace (/mi)       : ' + r.pacePerMi + ' /mi',
      'Speed            : ' + r.kmh + ' km/h (' + r.mph + ' mph)',
      '5K / 10K         : ' + r.splits['5K'] + ' / ' + r.splits['10K'],
      'Half / Marathon  : ' + r.splits.Half + ' / ' + r.splits.Marathon
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: '10 km, 50:00',
      modes: ['Calculate Pace'],
      code: true,
      placeholder: 'Enter "distance, time" (e.g., 10 km, 50:00 or 5 mi, 40:00)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
