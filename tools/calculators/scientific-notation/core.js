(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['scientific-notation'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const encoder = new TextEncoder();

  const SI_PREFIXES = {
    '-30': ['q', 'quecto'], '-27': ['r', 'ronto'], '-24': ['y', 'yocto'], '-21': ['z', 'zepto'],
    '-18': ['a', 'atto'], '-15': ['f', 'femto'], '-12': ['p', 'pico'], '-9': ['n', 'nano'],
    '-6': ['µ', 'micro'], '-3': ['m', 'milli'], '0': ['', ''], '3': ['k', 'kilo'],
    '6': ['M', 'mega'], '9': ['G', 'giga'], '12': ['T', 'tera'], '15': ['P', 'peta'],
    '18': ['E', 'exa'], '21': ['Z', 'zetta'], '24': ['Y', 'yotta'], '27': ['R', 'ronna'], '30': ['Q', 'quetta']
  };

  function parseNumericExpr(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 1,024 byte limit.');
    }
    const raw = input.trim().replace(/,/g, '');
    if (!raw) throw new Error('Enter a number (e.g., 0.000042, 6.022e23, or 3.5 × 10^6).');

    const sciMatch = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*[×x*]\s*10\^([+-]?\d+)$/i.exec(raw);
    let num;
    if (sciMatch) {
      num = Number(`${sciMatch[1]}e${sciMatch[2]}`);
    } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw)) {
      num = Number(raw);
    } else {
      throw new Error('Enter a valid decimal or scientific notation number (e.g., 1.25e-6 or 4.2 × 10^9).');
    }
    if (!Number.isFinite(num)) throw new Error('Number exceeds IEEE-754 finite range.');
    return num === 0 ? 0 : num;
  }

  function trimMantissa(str) {
    return str.includes('.') ? str.replace(/\.?0+$/, '') : str;
  }

  function expandDecimal(mantissaStr, exp, neg) {
    if (Math.abs(exp) > 30) return '(exponent too large for plain decimal)';
    const clean = mantissaStr.replace('.', '');
    const decPos = mantissaStr.includes('.') ? mantissaStr.indexOf('.') : mantissaStr.length;
    const target = decPos + exp;
    let out;
    if (target <= 0) {
      out = '0.' + '0'.repeat(-target) + clean;
    } else if (target >= clean.length) {
      out = clean + '0'.repeat(target - clean.length);
    } else {
      out = clean.slice(0, target) + '.' + clean.slice(target);
    }
    out = trimMantissa(out);
    return (neg ? '-' : '') + out;
  }

  function convertNotation(input) {
    const num = parseNumericExpr(input);
    if (num === 0) {
      return {
        value: 0,
        scientific: '0 × 10^0',
        eNotation: '0e+0',
        engineering: '0 × 10^0',
        siNotation: '0',
        decimal: '0',
        exponent: 0,
        engExponent: 0
      };
    }

    const neg = num < 0;
    const abs = Math.abs(num);
    const [mRaw, eRaw] = abs.toExponential(11).split('e');
    const exp = Number(eRaw);
    const mantissa = trimMantissa(mRaw);
    const sign = neg ? '-' : '';

    const engExp = Math.floor(exp / 3) * 3;
    const shift = exp - engExp; // 0, 1, or 2
    const engMantissaNum = Number(mantissa) * Math.pow(10, shift);
    const engMantissa = trimMantissa(engMantissaNum.toPrecision(12));
    const si = SI_PREFIXES[String(engExp)];
    const siNotation = si
      ? (si[0] ? `${sign}${engMantissa} ${si[0]} (${si[1]})` : `${sign}${engMantissa}`)
      : `${sign}${engMantissa} × 10^${engExp} (outside SI range)`;

    return {
      value: num,
      scientific: `${sign}${mantissa} × 10^${exp}`,
      eNotation: `${sign}${mantissa}e${exp >= 0 ? '+' : ''}${exp}`,
      engineering: `${sign}${engMantissa} × 10^${engExp}`,
      siNotation,
      decimal: expandDecimal(mantissa, exp, neg),
      exponent: exp,
      engExponent: engExp
    };
  }

  function formatNotation(input, mode = 'All formats') {
    const r = convertNotation(input);
    if (mode === 'Scientific') return r.scientific;
    if (mode === 'Engineering') return r.engineering;
    if (mode === 'Decimal') return r.decimal;
    return [
      `Scientific  : ${r.scientific}`,
      `E-notation  : ${r.eNotation}`,
      `Engineering : ${r.engineering}`,
      `SI prefix   : ${r.siNotation}`,
      `Decimal     : ${r.decimal}`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    convertNotation,
    formatNotation,
    panelConfig: {
      sample: '0.0000425',
      modes: ['All formats', 'Scientific', 'Engineering', 'Decimal'],
      code: true,
      placeholder: 'Enter decimal, 6.022e23, or 3.5 × 10^6…',
      limitText: 'Up to 1,024 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatNotation
    }
  };
}));
