(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cubic-solver"] = factory();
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

  const clean = n => (Math.abs(n) < 1e-11 ? 0 : cz(n));
  function calculate(input) {
    const t = checkStr(input, 'Enter coefficients "a, b, c, d" (e.g., 1, -6, 11, -6).');
    const [a, b, c, d] = parseNums(t, 4, 4, 'Enter 4 coefficients: "a, b, c, d".');
    if (a === 0) throw new Error('Leading coefficient a must be non-zero for a cubic equation.');
    const p = (3 * a * c - b * b) / (3 * a * a);
    const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
    const disc = (q * q) / 4 + (p * p * p) / 27;
    const shift = -b / (3 * a);
    let realRoots = [], complexRoots = [];
    if (disc > 1e-12) {
      const s = Math.sqrt(disc);
      const u = Math.cbrt(-q / 2 + s), v = Math.cbrt(-q / 2 - s);
      const x1 = clean(u + v + shift);
      const re = clean(-(u + v) / 2 + shift), im = clean(((u - v) * Math.sqrt(3)) / 2);
      realRoots = [x1];
      complexRoots = [[re, Math.abs(im)], [re, -Math.abs(im)]];
    } else if (Math.abs(disc) <= 1e-12) {
      if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) {
        realRoots = [clean(shift), clean(shift), clean(shift)];
      } else {
        const u = Math.cbrt(-q / 2);
        realRoots = [clean(2 * u + shift), clean(-u + shift), clean(-u + shift)].sort((x, y) => x - y);
      }
    } else {
      const r = Math.sqrt((-p * p * p) / 27);
      const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))));
      const m = 2 * Math.cbrt(r);
      realRoots = [
        clean(m * Math.cos(phi / 3) + shift),
        clean(m * Math.cos((phi + 2 * Math.PI) / 3) + shift),
        clean(m * Math.cos((phi + 4 * Math.PI) / 3) + shift)
      ].sort((x, y) => x - y);
    }
    return { a, b, c, d, discriminant: clean(-4 * p * p * p - 27 * q * q), realRoots, complexRoots };
  }
  function format(input) {
    const r = calculate(input);
    const lines = ['Depressed Δ      : ' + fmt(r.discriminant, 6), 'Real roots       : ' + r.realRoots.map(x => fmt(x, 6)).join(', ')];
    if (r.complexRoots.length) {
      const [re, im] = r.complexRoots[0];
      lines.push('Complex pair     : ' + fmt(re, 6) + ' ± ' + fmt(im, 6) + 'i');
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1, -6, 11, -6",
      modes: ["Solve Cubic"],
      code: true,
      placeholder: "Enter coefficients \"a, b, c, d\" for ax³ + bx² + cx + d = 0…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
