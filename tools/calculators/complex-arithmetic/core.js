(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["complex-arithmetic"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 6) => {
    const c = cz(n);
    if (c === 0) return '0';
    const a = Math.abs(c);
    if (a >= 1e12 || a < 1e-6) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(d))));
  };
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);
  function checkStr(input, emptyMsg) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error(emptyMsg);
    return t;
  }
  function parseNumToken(raw) {
    const s = raw
      .replace(/^[a-zA-Z0-9 _/()-]*[:=]\s*/, '')
      .replace(/^[$€£¥]/, '')
      .replace(/(?:%|years?|yrs?|months?|mo|days?|hrs?|hours?|mins?|secs?|km|cm|mm|ft|in|kg|lb|lbs|kw|hz|khz|mhz|ghz|deg|°|rad|oz|w|m|s|g)$/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error('Invalid number: "' + raw + '".');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter finite numbers.');
    return cz(v);
  }
  function parseNums(t, min, max, usage) {
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < min || parts.length > max) throw new Error(usage);
    return parts.map(parseNumToken);
  }

  function parseComplex(raw) {
    const s = raw.replace(/\s+/g, '');
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) return [cz(Number(s)), 0];
    const imagOnly = /^([+-]?(?:\d+\.?\d*|\.\d+)?)i$/i.exec(s);
    if (imagOnly) {
      const k = imagOnly[1];
      return [0, cz(k === '' || k === '+' ? 1 : k === '-' ? -1 : Number(k))];
    }
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+))([+-](?:\d+\.?\d*|\.\d+)?)i$/i.exec(s);
    if (!m) throw new Error('Invalid complex number: "' + raw + '". Use format like 3+4i.');
    const im = m[2] === '+' ? 1 : m[2] === '-' ? -1 : Number(m[2]);
    return [cz(Number(m[1])), cz(im)];
  }
  function fmtC(re, im) {
    const r = cz(Math.abs(re) < 1e-12 ? 0 : re), i = cz(Math.abs(im) < 1e-12 ? 0 : im);
    if (i === 0) return fmt(r, 6);
    if (r === 0) return fmt(i, 6) + 'i';
    return fmt(r, 6) + (i >= 0 ? ' + ' : ' - ') + fmt(Math.abs(i), 6) + 'i';
  }
  function calculate(input, mode = 'All Operations') {
    const t = checkStr(input, 'Enter two complex numbers (e.g., 3+4i, 1-2i) or "a, b, c, d".');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    let a, b, c, d;
    if (parts.length === 4) [a, b, c, d] = parts.map(parseNumToken);
    else if (parts.length === 2) { [a, b] = parseComplex(parts[0]); [c, d] = parseComplex(parts[1]); }
    else throw new Error('Enter 2 complex numbers ("3+4i, 1-2i") or 4 real parts ("3, 4, 1, -2").');
    const add = [cz(a + c), cz(b + d)];
    const sub = [cz(a - c), cz(b - d)];
    const mul = [cz(a * c - b * d), cz(a * d + b * c)];
    const denom = c * c + d * d;
    const div = denom > 0 ? [cz((a * c + b * d) / denom), cz((b * c - a * d) / denom)] : null;
    if (mode === 'Divide (z1 ÷ z2)' && !div) throw new Error('Cannot divide by 0 + 0i.');
    const polar = (re, im) => ({ r: cz(Math.hypot(re, im)), deg: cz((Math.atan2(im, re) * 180) / Math.PI) });
    return { mode, z1: [a, b], z2: [c, d], add, sub, mul, div, polar1: polar(a, b), polar2: polar(c, d) };
  }
  function format(input, mode = 'All Operations') {
    const r = calculate(input, mode);
    if (mode === 'Add (z1 + z2)') return 'z1 + z2          : ' + fmtC(...r.add);
    if (mode === 'Subtract (z1 - z2)') return 'z1 - z2          : ' + fmtC(...r.sub);
    if (mode === 'Multiply (z1 × z2)') return 'z1 × z2          : ' + fmtC(...r.mul);
    if (mode === 'Divide (z1 ÷ z2)') return 'z1 ÷ z2          : ' + fmtC(...r.div);
    return [
      'z1               : ' + fmtC(...r.z1) + '  (|z1| = ' + fmt(r.polar1.r, 4) + ' ∠ ' + fmt(r.polar1.deg, 2) + '°)',
      'z2               : ' + fmtC(...r.z2) + '  (|z2| = ' + fmt(r.polar2.r, 4) + ' ∠ ' + fmt(r.polar2.deg, 2) + '°)',
      'z1 + z2          : ' + fmtC(...r.add),
      'z1 - z2          : ' + fmtC(...r.sub),
      'z1 × z2          : ' + fmtC(...r.mul),
      'z1 ÷ z2          : ' + (r.div ? fmtC(...r.div) : 'Undefined (div by 0)')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3+4i, 1-2i",
      modes: ["All Operations","Add (z1 + z2)","Subtract (z1 - z2)","Multiply (z1 × z2)","Divide (z1 ÷ z2)"],
      code: true,
      placeholder: "Enter \"3+4i, 1-2i\" or \"a, b, c, d\" (z1 = a+bi, z2 = c+di)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
