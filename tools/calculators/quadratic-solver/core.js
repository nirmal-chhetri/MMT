(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["quadratic-solver"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n);
  const fmt = n => String(cz(Number(cz(n).toFixed(6))));

  function solve(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error('Enter coefficients "a, b, c" for ax² + bx + c = 0 (e.g., 1, -3, 2).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 3) throw new Error('Enter 3 coefficients: "a, b, c" (e.g., 1, -3, 2).');
    const [a, b, c] = parts.map(p => {
      const s = p.replace(/^[abc]\s*[:=]\s*/i, '').trim();
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/.test(s)) throw new Error('Invalid coefficient: "' + p + '".');
      return Number(s);
    });
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) throw new Error('Coefficients must be finite.');
    if (a === 0) throw new Error('Coefficient "a" must be non-zero for a quadratic equation.');

    const disc = cz(b * b - 4 * a * c);
    const vx = cz(-b / (2 * a));
    const vy = cz(a * vx * vx + b * vx + c);

    if (disc > 0) {
      const sqrtD = Math.sqrt(disc);
      const q = -0.5 * (b + (b >= 0 ? sqrtD : -sqrtD));
      const r1 = cz(q !== 0 ? q / a : (-b + sqrtD) / (2 * a));
      const r2 = cz(q !== 0 ? c / q : (-b - sqrtD) / (2 * a));
      const roots = [r1, r2].sort((x, y) => y - x);
      return { a, b, c, discriminant: disc, kind: 'real', roots, vertex: [vx, vy] };
    }
    if (disc === 0) {
      return { a, b, c, discriminant: 0, kind: 'repeated', roots: [vx], vertex: [vx, vy] };
    }
    const imag = cz(Math.sqrt(-disc) / (2 * Math.abs(a)));
    return {
      a, b, c, discriminant: disc, kind: 'complex',
      real: vx, imag,
      rootsText: [fmt(vx) + ' + ' + fmt(imag) + 'i', fmt(vx) + ' - ' + fmt(imag) + 'i'],
      vertex: [vx, vy]
    };
  }

  function format(input, mode = 'Summary') {
    const r = solve(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const lines = [
      'Equation         : ' + fmt(r.a) + 'x² + ' + fmt(r.b) + 'x + ' + fmt(r.c) + ' = 0',
      'Discriminant (Δ) : ' + fmt(r.discriminant),
      'Vertex (h, k)    : (' + fmt(r.vertex[0]) + ', ' + fmt(r.vertex[1]) + ')'
    ];
    if (r.kind === 'real') {
      lines.push('Root type        : Two distinct real roots');
      lines.push('x₁               : ' + fmt(r.roots[0]));
      lines.push('x₂               : ' + fmt(r.roots[1]));
    } else if (r.kind === 'repeated') {
      lines.push('Root type        : One repeated real root');
      lines.push('x                : ' + fmt(r.roots[0]));
    } else {
      lines.push('Root type        : Complex conjugate roots');
      lines.push('x₁               : ' + r.rootsText[0]);
      lines.push('x₂               : ' + r.rootsText[1]);
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, solve, format,
    panelConfig: {
      sample: '1, -3, 2',
      modes: ['Summary', 'JSON'],
      code: true,
      placeholder: 'Enter "a, b, c" for ax² + bx + c = 0 (e.g., 1, -3, 2 or 1, 2, 5)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
