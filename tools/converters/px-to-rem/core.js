(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['px-to-rem'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_ROOT_PX = 16;
  const PX_PER_PT = 96 / 72; // CSS 1in = 96px = 72pt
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

  function convertCssSize(input, mode = 'Auto (px default)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a CSS size (e.g., 24, 24 @ 18, 1.5rem, or 12pt).');

    const parts = trimmed.split(/@|,/);
    if (parts.length > 2) {
      throw new Error('Use format "value" or "value @ rootPx" (e.g., 24 @ 18).');
    }

    let rootPx = DEFAULT_ROOT_PX;
    if (parts.length === 2) {
      const rootStr = parts[1].trim().toLowerCase();
      const rm = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(?:px)?$/.exec(rootStr);
      if (!rm) {
        throw new Error('Root font size must be a positive number in px (e.g., 24 @ 18).');
      }
      rootPx = Number(rm[1]);
      if (!Number.isFinite(rootPx) || rootPx <= 0) {
        throw new Error('Root font size must be greater than 0 px.');
      }
    }

    const valStr = parts[0].trim().toLowerCase();
    const vm = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z%]*)$/.exec(valStr);
    if (!vm) {
      throw new Error('Enter a valid size with optional unit: px, rem, em, pt, or % (e.g., 24 @ 18).');
    }
    const val = Number(vm[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');

    const suffix = vm[2];
    const unitMap = Object.assign(Object.create(null), {
      px: 'px', rem: 'rem', em: 'em', pt: 'pt', '%': '%'
    });

    let unit;
    if (suffix) {
      unit = unitMap[suffix];
      if (!unit) throw new Error(`Unknown CSS unit "${suffix}". Use px, rem, em, pt, or %.`);
    } else if (mode === 'REM to PX') {
      unit = 'rem';
    } else if (mode === 'EM to PX') {
      unit = 'em';
    } else if (mode === 'PT to PX') {
      unit = 'pt';
    } else {
      unit = 'px';
    }

    let px;
    if (unit === 'px') px = val;
    else if (unit === 'rem' || unit === 'em') px = val * rootPx;
    else if (unit === 'pt') px = val * PX_PER_PT;
    else px = (val / 100) * rootPx;

    if (!Number.isFinite(px)) throw new Error('Value is too large to convert.');

    const cleanPx = cleanZero(px);
    const rem = cleanZero(cleanPx / rootPx);
    const em = rem;
    const pt = cleanZero(cleanPx / PX_PER_PT);
    const percent = cleanZero(rem * 100);
    if (!Number.isFinite(rem) || !Number.isFinite(percent)) {
      throw new Error('Value is too large to convert.');
    }

    return { fromUnit: unit, rootPx: cleanZero(rootPx), px: cleanPx, rem, em, pt, percent };
  }

  function formatCssSize(input, mode = 'Auto (px default)') {
    const r = convertCssSize(input, mode);
    const rows = [
      ['Pixels (px)', `${fmt(r.px, 4)}px`],
      ['REM (rem)', `${fmt(r.rem, 6)}rem`],
      ['EM (em)', `${fmt(r.em, 6)}em`],
      ['Points (pt)', `${fmt(r.pt, 4)}pt`],
      ['Percent (%)', `${fmt(r.percent, 4)}%`],
      ['Root font size', `${fmt(r.rootPx, 4)}px`]
    ];
    return rows.map(([k, v]) => `${k.padEnd(16)}: ${v}`).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    DEFAULT_ROOT_PX,
    PX_PER_PT,
    convertCssSize,
    formatCssSize,
    panelConfig: {
      sample: '24 @ 16',
      modes: ['Auto (px default)', 'PX to REM / EM / PT', 'REM to PX', 'EM to PX', 'PT to PX'],
      code: true,
      placeholder: 'Enter CSS size (e.g., 24, 24 @ 18, 1.5rem, or 12pt)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatCssSize
    }
  };
}));
