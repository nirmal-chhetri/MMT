(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['cgpa-calc'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536;
  const MODES = ['CGPA from semesters', 'CGPA to percentage', 'Percentage to CGPA'];
  const NUM_RE = /^\d+(?:\.\d+)?$/;

  function parseNumber(raw, label) {
    const s = raw.trim();
    if (!NUM_RE.test(s)) {
      throw new Error(`Invalid ${label} "${s}". Enter a non-negative number.`);
    }
    const n = Number(s);
    if (!Number.isFinite(n)) throw new Error(`${label} must be finite.`);
    return n;
  }

  function calcFromSemesters(input) {
    const lines = input.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      throw new Error('Enter one semester per line as "SGPA, credits" (for example: 8.4, 22).');
    }
    let weighted = 0;
    let totalCredits = 0;
    for (let i = 0; i < lines.length; i++) {
      const cleaned = lines[i].replace(/^[^:]+:\s*/, '');
      const parts = cleaned.split(/[,\s]+/).filter(Boolean);
      if (parts.length !== 2) {
        throw new Error(`Line ${i + 1}: use "SGPA, credits" (for example: 8.4, 22).`);
      }
      const sgpa = parseNumber(parts[0], 'SGPA');
      const credits = parseNumber(parts[1], 'credits');
      if (sgpa < 0 || sgpa > 10) {
        throw new Error(`Line ${i + 1}: SGPA must be between 0 and 10.`);
      }
      if (credits <= 0) {
        throw new Error(`Line ${i + 1}: credits must be greater than 0.`);
      }
      weighted += sgpa * credits;
      totalCredits += credits;
    }
    const cgpa = weighted / totalCredits;
    const pct95 = Math.min(100, cgpa * 9.5);
    const pct10 = cgpa * 10;
    const gpa4 = (cgpa / 10) * 4;
    return [
      `CGPA (10-point): ${cgpa.toFixed(2)}`,
      `Semesters: ${lines.length}`,
      `Total credits: ${Number(totalCredits.toFixed(2))}`,
      `Est. percentage (× 9.5): ${pct95.toFixed(2)}%`,
      `Est. percentage (× 10): ${pct10.toFixed(2)}%`,
      `Proportional 4.0 GPA: ${gpa4.toFixed(2)}`,
      'Note: Conversion formulas vary by university; verify your institution rule.'
    ].join('\n');
  }

  function calcCgpaToPct(input) {
    const cgpa = parseNumber(input, 'CGPA');
    if (cgpa < 0 || cgpa > 10) {
      throw new Error('Enter a CGPA between 0 and 10.');
    }
    const pct95 = Math.min(100, cgpa * 9.5);
    const pctSub = Math.max(0, Math.min(100, (cgpa - 0.5) * 10));
    const pct10 = cgpa * 10;
    return [
      `CGPA: ${cgpa.toFixed(2)} / 10`,
      `CBSE / × 9.5 formula: ${pct95.toFixed(2)}%`,
      `(CGPA − 0.5) × 10 formula: ${pctSub.toFixed(2)}%`,
      `Direct × 10 formula: ${pct10.toFixed(2)}%`,
      'Note: Check which formula your university transcript specifies.'
    ].join('\n');
  }

  function calcPctToCgpa(input) {
    const pct = parseNumber(input, 'percentage');
    if (pct < 0 || pct > 100) {
      throw new Error('Enter a percentage between 0 and 100.');
    }
    const c95 = Math.min(10, pct / 9.5);
    const c10 = pct / 10;
    return [
      `Percentage: ${pct.toFixed(2)}%`,
      `CGPA (÷ 9.5, max 10): ${c95.toFixed(2)}`,
      `CGPA (÷ 10): ${c10.toFixed(2)}`,
      'Note: Official conversion rules vary by board and university.'
    ].join('\n');
  }

  function run(input, mode = MODES[0]) {
    if (typeof input !== 'string') throw new Error('Enter CGPA or semester data.');
    if (new TextEncoder().encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds 65,536 bytes.');
    }
    const trimmed = input.trim();
    if (!trimmed) {
      throw new Error('Enter semester SGPAs and credits, or a value to convert.');
    }
    if (mode === MODES[1]) return calcCgpaToPct(trimmed);
    if (mode === MODES[2]) return calcPctToCgpa(trimmed);
    return calcFromSemesters(trimmed);
  }

  const panelConfig = {
    modes: MODES,
    sample: '8.2, 20\n8.6, 22\n9.0, 24',
    code: false,
    placeholder: '8.2, 20\n8.6, 22\n9.0, 24',
    limitText: 'One semester per line: SGPA, credits',
    maxInputBytes: MAX_INPUT_BYTES,
    run
  };

  return { MODES, run, panelConfig };
}));
