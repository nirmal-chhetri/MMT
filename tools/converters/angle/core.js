(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['angle'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || n === 0 ? 0 : n;
  }

  function fmt(n, digits = 6) {
    const c = cleanZero(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(8)).toExponential();
    }
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function toDms(deg) {
    const neg = deg < 0;
    const abs = Math.abs(deg);
    let d = Math.floor(abs);
    const minFull = (abs - d) * 60;
    let m = Math.floor(minFull);
    let s = cleanZero((minFull - m) * 60);
    if (Number(s.toFixed(2)) >= 60) {
      s = 0;
      m += 1;
    }
    if (m >= 60) {
      m = 0;
      d += 1;
    }
    const isZero = d === 0 && m === 0 && Number(s.toFixed(2)) === 0;
    const sign = neg && !isZero ? '-' : '';
    return {
      degrees: d,
      minutes: m,
      seconds: s,
      negative: neg && !isZero,
      text: `${sign}${d}° ${m}' ${fmt(s, 2)}"`
    };
  }

  function parsePiRadians(s) {
    const normalized = s.replace(/π/g, 'pi').replace(/\s+/g, '');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)?)(\*?pi)(?:\/(\d+\.?\d*))?$/.exec(normalized);
    if (!m) return null;
    let coeff = 1;
    if (m[1] === '-') coeff = -1;
    else if (m[1] === '+' || m[1] === '') coeff = 1;
    else coeff = Number(m[1]);
    const denom = m[3] ? Number(m[3]) : 1;
    if (!Number.isFinite(coeff) || !Number.isFinite(denom) || denom === 0) {
      throw new Error('Invalid radian expression.');
    }
    return (coeff * Math.PI) / denom;
  }

  function convertAngle(input, mode = 'Auto (deg default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter an angle (e.g., 45.5 deg, pi/2 rad, 100 grad, or 45° 30\' 0").');
    const s = trimmed.toLowerCase().replace(/,/g, '');

    const dmsRe = /^([+-]?)(\d+(?:\.\d+)?)\s*(?:°|deg|d)\s*(\d+(?:\.\d+)?)\s*(?:'|′|min|m)(?:\s*(\d+(?:\.\d+)?)\s*(?:"|″|sec|s)?)?$/;
    const dmsMatch = dmsRe.exec(s);
    if (dmsMatch) {
      const sign = dmsMatch[1] === '-' ? -1 : 1;
      const d = Number(dmsMatch[2]);
      const mn = Number(dmsMatch[3]);
      const sc = dmsMatch[4] !== undefined ? Number(dmsMatch[4]) : 0;
      if (!Number.isFinite(d) || !Number.isFinite(mn) || !Number.isFinite(sc)) {
        throw new Error('Enter finite DMS numbers.');
      }
      if (mn >= 60 || sc >= 60) {
        throw new Error('DMS minutes and seconds must be less than 60.');
      }
      const deg = cleanZero(sign * (d + mn / 60 + sc / 3600));
      return buildResult(deg, 'dms');
    }

    const piCandidate = s.replace(/\s*(?:rad|radians?|r)$/i, '');
    if (piCandidate.includes('pi') || piCandidate.includes('π')) {
      const rad = parsePiRadians(piCandidate);
      if (rad !== null) {
        return buildResult(cleanZero((rad * 180) / Math.PI), 'rad');
      }
    }

    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z°]*)$/.exec(s);
    if (!m) {
      throw new Error('Enter a valid angle: degrees, radians (e.g. pi/2), gradians, turns, or DMS (45° 30\' 0").');
    }
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');

    const suffix = m[2];
    const unitMap = Object.assign(Object.create(null), {
      deg: 'deg', degree: 'deg', degrees: 'deg', '°': 'deg',
      rad: 'rad', radian: 'rad', radians: 'rad',
      grad: 'grad', grads: 'grad', gradian: 'grad', gradians: 'grad', gon: 'grad',
      turn: 'turn', turns: 'turn', rev: 'turn', revolution: 'turn', revolutions: 'turn'
    });

    let unit;
    if (suffix) {
      unit = unitMap[suffix];
      if (!unit) throw new Error(`Unknown angle unit "${suffix}". Use deg, rad, grad, turn, or DMS.`);
    } else if (mode === 'Radians (rad)') {
      unit = 'rad';
    } else if (mode === 'Gradians (gon)') {
      unit = 'grad';
    } else if (mode === 'Turns (rev)') {
      unit = 'turn';
    } else {
      unit = 'deg';
    }

    let deg;
    if (unit === 'deg') deg = val;
    else if (unit === 'rad') deg = (val * 180) / Math.PI;
    else if (unit === 'grad') deg = val * 0.9;
    else deg = val * 360;

    if (!Number.isFinite(deg)) throw new Error('Value is too large to convert.');
    return buildResult(cleanZero(deg), unit);
  }

  function buildResult(deg, fromUnit) {
    const rad = cleanZero((deg * Math.PI) / 180);
    const grad = cleanZero((deg * 10) / 9);
    const turns = cleanZero(deg / 360);
    const normalizedDeg = cleanZero(((deg % 360) + 360) % 360);
    const dms = toDms(deg);
    if (!Number.isFinite(rad) || !Number.isFinite(grad)) {
      throw new Error('Value is too large to convert.');
    }
    return { fromUnit, deg, rad, grad, turns, normalizedDeg, dms };
  }

  function formatAngle(input, mode = 'Auto (deg default)') {
    const r = convertAngle(input, mode);
    const rows = [
      ['Degrees (°)', `${fmt(r.deg, 6)}°`],
      ['Radians (rad)', `${fmt(r.rad, 6)} rad`],
      ['Gradians (gon)', `${fmt(r.grad, 6)} gon`],
      ['Turns (rev)', `${fmt(r.turns, 6)} turn`],
      ['DMS', r.dms.text],
      ['Normalized [0,360)', `${fmt(r.normalizedDeg, 6)}°`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(20)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    toDms,
    convertAngle,
    formatAngle,
    panelConfig: {
      sample: '45.5 deg',
      modes: ['Auto (deg default)', 'Degrees (°)', 'Radians (rad)', 'Gradians (gon)', 'Turns (rev)', 'DMS (D° M\' S")'],
      code: true,
      placeholder: 'Enter angle (e.g., 45.5 deg, pi/2 rad, 100 grad, 0.25 turn, or 45° 30\' 0")…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatAngle
    }
  };
}));
