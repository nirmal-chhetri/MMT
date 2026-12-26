(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cooking-scaler"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const encoder = new TextEncoder();

  function parseQty(str) {
    const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(str);
    if (mixed) {
      const den = Number(mixed[3]);
      if (den === 0) throw new Error('Fraction denominator cannot be 0.');
      return Number(mixed[1]) + Number(mixed[2]) / den;
    }
    const frac = /^(\d+)\/(\d+)$/.exec(str);
    if (frac) {
      const den = Number(frac[2]);
      if (den === 0) throw new Error('Fraction denominator cannot be 0.');
      return Number(frac[1]) / den;
    }
    return Number(str);
  }

  function fmtQty(n) {
    const clean = Math.abs(n) < 1e-12 ? 0 : n;
    const whole = Math.floor(clean + 1e-9);
    const rem = clean - whole;
    const fracs = [[1/8,'1/8'],[1/4,'1/4'],[1/3,'1/3'],[3/8,'3/8'],[1/2,'1/2'],[5/8,'5/8'],[2/3,'2/3'],[3/4,'3/4'],[7/8,'7/8']];
    if (rem < 0.02) return String(whole);
    if (rem > 0.98) return String(whole + 1);
    for (const [val, label] of fracs) {
      if (Math.abs(rem - val) < 0.015) return whole > 0 ? whole + ' ' + label : label;
    }
    return String(Number(clean.toFixed(2)));
  }

  function scaleRecipe(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    const lines = input.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('Line 1: scale (e.g., "4 -> 6" or "2x"). Remaining lines: ingredients.');

    let factor;
    const arrow = /^(\d+(?:\.\d+)?)\s*(?:->|→|to)\s*(\d+(?:\.\d+)?)$/i.exec(lines[0]);
    const mult = /^(\d+(?:\.\d+)?)\s*[x×]$/i.exec(lines[0]);
    if (arrow) {
      const from = Number(arrow[1]), to = Number(arrow[2]);
      if (from <= 0 || to <= 0) throw new Error('Servings must be greater than 0.');
      factor = to / from;
    } else if (mult) {
      factor = Number(mult[1]);
      if (factor <= 0) throw new Error('Multiplier must be greater than 0.');
    } else {
      throw new Error('Line 1 must specify servings "4 -> 6" or multiplier "2x".');
    }

    const scaled = lines.slice(1).map(line => {
      const m = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)(\s+.*)?$/.exec(line);
      if (!m) return line;
      const qty = parseQty(m[1]) * factor;
      return fmtQty(qty) + (m[2] || '');
    });
    return { factor: Number(factor.toFixed(4)), lines: scaled };
  }

  function format(input) {
    const r = scaleRecipe(input);
    return ['Scale factor: ' + r.factor + '×', ''].concat(r.lines).join('\n');
  }

  return {
    MAX_INPUT_BYTES, scaleRecipe, format,
    panelConfig: {
      sample: '4 -> 6\n2 cups flour\n1/2 tsp salt\n1 1/4 cups milk',
      modes: ['Scale Recipe'],
      code: true,
      placeholder: 'Line 1: "4 -> 6" or "2x", then one ingredient per line…',
      limitText: 'Up to 4,096 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
