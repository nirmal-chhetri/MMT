(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['fraction'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
  const encoder = new TextEncoder();

  function assertSize(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 2,048 byte limit.');
    }
  }

  function gcdBig(a, b) {
    let x = a < 0n ? -a : a;
    let y = b < 0n ? -b : b;
    while (y !== 0n) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x;
  }

  function formatMixed(num, den) {
    if (num === 0n) return '0';
    const neg = num < 0n;
    const abs = neg ? -num : num;
    if (den === 1n) return num.toString();
    if (abs < den) return `${num}/${den}`;
    const whole = abs / den;
    const rem = abs % den;
    if (rem === 0n) return (neg ? '-' : '') + whole.toString();
    return `${neg ? '-' : ''}${whole} ${rem}/${den}`;
  }

  function reduceFraction(num, den) {
    if (den === 0n) throw new Error('Denominator cannot be zero.');
    if (num === 0n) {
      return { numerator: '0', denominator: '1', fraction: '0/1', mixed: '0', decimal: 0 };
    }
    let n = num, d = den;
    if (d < 0n) { n = -n; d = -d; }
    const g = gcdBig(n, d);
    n /= g;
    d /= g;
    const dec = Number(n) / Number(d);
    return {
      numerator: n.toString(),
      denominator: d.toString(),
      fraction: `${n}/${d}`,
      mixed: formatMixed(n, d),
      decimal: Number.isFinite(dec) ? (dec === 0 ? 0 : Number(dec.toPrecision(12))) : null
    };
  }

  // Continued fraction rational approximation for long/repeating decimals (e.g., 0.3333333 -> 1/3).
  function bestRationalApprox(val, maxDen = 10000) {
    const neg = val < 0;
    let x = Math.abs(val);
    let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
    let b = x;
    for (let iter = 0; iter < 32; iter++) {
      const a = Math.floor(b);
      const h = a * h1 + h2;
      const k = a * k1 + k2;
      if (k > maxDen) break;
      h2 = h1; h1 = h;
      k2 = k1; k1 = k;
      if (Math.abs(x - h1 / k1) <= 1e-6) break;
      const rem = b - a;
      if (rem < 1e-12) break;
      b = 1 / rem;
    }
    return reduceFraction(BigInt(neg ? -h1 : h1), BigInt(k1));
  }

  function decimalToFraction(input) {
    assertSize(input);
    const s = input.trim();
    const m = /^([+-])?(\d+)(?:\.(\d+))?$|^([+-])?\.(\d+)$/.exec(s);
    if (!m) throw new Error('Enter a decimal number (e.g., 0.375 or -2.75).');
    const neg = (m[1] || m[4]) === '-';
    const intPart = m[2] || '0';
    const fracPart = (m[3] || m[5] || '').replace(/0+$/, '');
    if (intPart.length + fracPart.length > 30) {
      throw new Error('Use at most 30 significant digits.');
    }
    const den = 10n ** BigInt(fracPart.length);
    let num = BigInt(intPart) * den + BigInt(fracPart || '0');
    if (neg && num !== 0n) num = -num;
    const exact = reduceFraction(num, den);
    let approx = null;
    if (fracPart.length >= 5 && BigInt(exact.denominator) > 1000n) {
      const val = Number(s);
      if (Number.isFinite(val)) {
        const candidate = bestRationalApprox(val);
        if (candidate.fraction !== exact.fraction && BigInt(candidate.denominator) <= 1000n) {
          approx = candidate.fraction;
        }
      }
    }
    return { ...exact, approx };
  }

  function simplifyFraction(input) {
    assertSize(input);
    const s = input.trim();
    const mixed = /^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
    if (mixed) {
      const whole = BigInt(mixed[1]);
      const numPart = BigInt(mixed[2]);
      const denPart = BigInt(mixed[3]);
      if (denPart === 0n) throw new Error('Denominator cannot be zero.');
      const neg = s.startsWith('-');
      const absWhole = whole < 0n ? -whole : whole;
      const totalNum = absWhole * denPart + numPart;
      return reduceFraction(neg ? -totalNum : totalNum, denPart);
    }
    const simple = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/.exec(s);
    if (!simple) throw new Error('Enter a fraction like 18/24 or mixed number like 2 6/8.');
    return reduceFraction(BigInt(simple[1]), BigInt(simple[2]));
  }

  function computeGcdLcm(input) {
    assertSize(input);
    const tokens = input.trim().split(/[\s,;]+/).filter(Boolean);
    if (tokens.length < 2) throw new Error('Enter at least two integers separated by commas or spaces (e.g., 12, 18, 24).');
    if (tokens.length > 100) throw new Error('Enter at most 100 integers.');
    const ints = [];
    for (const tok of tokens) {
      if (!/^[+-]?\d+$/.test(tok) || tok.length > 40) {
        throw new Error(`Invalid integer "${tok}".`);
      }
      ints.push(BigInt(tok));
    }
    if (ints.every(v => v === 0n)) throw new Error('At least one integer must be non-zero.');

    let gcd = 0n;
    let lcm = ints[0] < 0n ? -ints[0] : ints[0];
    for (const v of ints) {
      const abs = v < 0n ? -v : v;
      gcd = gcdBig(gcd, abs);
      if (lcm === 0n || abs === 0n) lcm = 0n;
      else lcm = (lcm / gcdBig(lcm, abs)) * abs;
    }
    return {
      values: ints.map(v => v.toString()),
      gcd: gcd.toString(),
      lcm: lcm.toString()
    };
  }

  function runFraction(input, mode = 'Auto') {
    assertSize(input);
    const raw = input.trim();
    if (!raw) throw new Error('Enter a decimal (0.375), fraction (18/24), or integer list (12, 18, 24).');

    if (mode === 'GCD & LCM' || (mode === 'Auto' && /[,;]|\s+\d/.test(raw) && !raw.includes('/'))) {
      const r = computeGcdLcm(raw);
      return [
        `Integers: ${r.values.join(', ')}`,
        `GCD     : ${r.gcd}`,
        `LCM     : ${r.lcm}`
      ].join('\n');
    }

    const r = (mode === 'Simplify Fraction' || (mode === 'Auto' && raw.includes('/')))
      ? simplifyFraction(raw)
      : decimalToFraction(raw);

    const lines = [
      `Reduced fraction: ${r.fraction}`,
      `Mixed number    : ${r.mixed}`,
      `Decimal         : ${r.decimal !== null ? r.decimal : '(exceeds float range)'}`
    ];
    if (r.approx) lines.push(`Simple approx   : ≈ ${r.approx}`);
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    gcdBig,
    decimalToFraction,
    simplifyFraction,
    computeGcdLcm,
    runFraction,
    panelConfig: {
      sample: '2.75',
      modes: ['Auto', 'Decimal to Fraction', 'Simplify Fraction', 'GCD & LCM'],
      code: true,
      placeholder: 'Enter 0.375, 18/24, 2 6/8, or "12, 18, 24" for GCD/LCM…',
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: runFraction
    }
  };
}));
