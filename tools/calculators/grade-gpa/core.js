(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['grade-gpa'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const encoder = new TextEncoder();

  const LETTER_POINTS = Object.assign(Object.create(null), {
    'A+': 4.0, A: 4.0, 'A-': 3.7,
    'B+': 3.3, B: 3.0, 'B-': 2.7,
    'C+': 2.3, C: 2.0, 'C-': 1.7,
    'D+': 1.3, D: 1.0, 'D-': 0.7,
    F: 0.0
  });

  const PCT_SCALE = [
    [93, 'A', 4.0],
    [90, 'A-', 3.7],
    [87, 'B+', 3.3],
    [83, 'B', 3.0],
    [80, 'B-', 2.7],
    [77, 'C+', 2.3],
    [73, 'C', 2.0],
    [70, 'C-', 1.7],
    [67, 'D+', 1.3],
    [63, 'D', 1.0],
    [60, 'D-', 0.7],
    [0, 'F', 0.0]
  ];

  function cleanZero(n) {
    return Object.is(n, -0) || Math.abs(n) < 1e-12 ? 0 : n;
  }

  function pctToGrade(pct) {
    for (const [minPct, letter, gpa] of PCT_SCALE) {
      if (pct >= minPct) return { letter, gpa };
    }
    return { letter: 'F', gpa: 0.0 };
  }

  function parseStrictNum(raw, label) {
    const s = raw.trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
      throw new Error(`Invalid number "${raw.trim()}" for ${label}.`);
    }
    const n = Number(s);
    if (!Number.isFinite(n)) throw new Error(`${label} must be a finite number.`);
    return cleanZero(n);
  }

  function calculateWeightedGrade(trimmed) {
    const tokens = trimmed.split(/[\n,;]+/).map(t => t.trim()).filter(Boolean);
    if (tokens.length === 0) throw new Error('Enter weighted scores like "90:30%, 85:70%".');

    const items = [];
    let weightedSum = 0;
    let totalWeight = 0;

    for (let i = 0; i < tokens.length; i++) {
      const m = /^([+-]?(?:\d+\.?\d*|\.\d+))\s*%?\s*:\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*%?$/.exec(tokens[i]);
      if (!m) {
        throw new Error(`Item ${i + 1} ("${tokens[i]}") must use "score:weight%" format (e.g., 90:30%).`);
      }
      const score = parseStrictNum(m[1], `score in item ${i + 1}`);
      const weight = parseStrictNum(m[2], `weight in item ${i + 1}`);
      if (score < 0 || score > 200) {
        throw new Error(`Score in item ${i + 1} must be between 0 and 200.`);
      }
      if (weight < 0) {
        throw new Error(`Weight in item ${i + 1} cannot be negative.`);
      }
      weightedSum += score * weight;
      totalWeight += weight;
      items.push({ score, weight });
    }

    if (totalWeight <= 0) {
      throw new Error('Total weight must be greater than 0.');
    }

    const weightedPct = cleanZero(weightedSum / totalWeight);
    const mapped = pctToGrade(weightedPct);
    const remainingWeight = cleanZero(100 - totalWeight);

    return {
      kind: 'weighted',
      itemCount: items.length,
      items,
      totalWeight: cleanZero(totalWeight),
      remainingWeight,
      weightedPct: cleanZero(Number(weightedPct.toFixed(4))),
      letter: mapped.letter,
      gpa: mapped.gpa
    };
  }

  function calculateCourseGpa(trimmed) {
    const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) throw new Error('Enter course lines like "Math, 3, A".');

    const courses = [];
    let totalCredits = 0;
    let qualityPoints = 0;

    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim());
      let name, creditsRaw, gradeRaw;
      if (cols.length === 3) {
        [name, creditsRaw, gradeRaw] = cols;
        if (!name) name = `Course ${i + 1}`;
      } else if (cols.length === 2) {
        name = `Course ${i + 1}`;
        [creditsRaw, gradeRaw] = cols;
      } else {
        throw new Error(`Line ${i + 1} must use "Course, Credits, Grade" (e.g., Math, 3, A).`);
      }

      const credits = parseStrictNum(creditsRaw, `credits on line ${i + 1}`);
      if (credits <= 0 || credits > 100) {
        throw new Error(`Credits on line ${i + 1} must be greater than 0 and at most 100.`);
      }

      const gUpper = gradeRaw.toUpperCase();
      let points;
      let gradeLabel;
      if (Object.prototype.hasOwnProperty.call(LETTER_POINTS, gUpper)) {
        points = LETTER_POINTS[gUpper];
        gradeLabel = gUpper;
      } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)\s*%$/.test(gradeRaw)) {
        const pct = parseStrictNum(gradeRaw.replace(/%$/, ''), `percentage on line ${i + 1}`);
        if (pct < 0 || pct > 200) throw new Error(`Percentage on line ${i + 1} must be between 0% and 200%.`);
        const mapped = pctToGrade(pct);
        points = mapped.gpa;
        gradeLabel = `${pct}% (${mapped.letter})`;
      } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(gradeRaw)) {
        const num = parseStrictNum(gradeRaw, `grade on line ${i + 1}`);
        if (num < 0 || num > 200) throw new Error(`Grade on line ${i + 1} must be between 0 and 200.`);
        if (num <= 4.0) {
          points = num;
          gradeLabel = num.toFixed(2);
        } else {
          const mapped = pctToGrade(num);
          points = mapped.gpa;
          gradeLabel = `${num}% (${mapped.letter})`;
        }
      } else {
        throw new Error(`Unknown grade "${gradeRaw}" on line ${i + 1}. Use A+..F, 0.0–4.0, or a percentage.`);
      }

      const qp = cleanZero(credits * points);
      totalCredits += credits;
      qualityPoints += qp;
      courses.push({ name, credits, grade: gradeLabel, points, qualityPoints: cleanZero(Number(qp.toFixed(4))) });
    }

    if (totalCredits <= 0) throw new Error('Total credits must be greater than 0.');
    const gpa = cleanZero(qualityPoints / totalCredits);

    return {
      kind: 'gpa',
      courseCount: courses.length,
      courses,
      totalCredits: cleanZero(Number(totalCredits.toFixed(4))),
      qualityPoints: cleanZero(Number(qualityPoints.toFixed(4))),
      gpa: cleanZero(Number(gpa.toFixed(4)))
    };
  }

  function calculateGradeGpa(input, mode = 'Auto') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 4,096 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) {
      throw new Error('Enter weighted scores (90:30%, 85:70%) or course lines (Math, 3, A).');
    }

    if (mode === 'Weighted Grade (%)') return calculateWeightedGrade(trimmed);
    if (mode === 'Course GPA (4.0)') return calculateCourseGpa(trimmed);

    const isWeighted = trimmed.includes(':');
    return isWeighted ? calculateWeightedGrade(trimmed) : calculateCourseGpa(trimmed);
  }

  function formatGradeGpa(input, mode = 'Auto') {
    const r = calculateGradeGpa(input, mode === 'JSON' ? 'Auto' : mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);

    if (r.kind === 'weighted') {
      const lines = [
        `Weighted average    : ${r.weightedPct.toFixed(2)}%`,
        `Letter equivalent   : ${r.letter}`,
        `4.0 GPA equivalent  : ${r.gpa.toFixed(2)} / 4.00`,
        `Total weight        : ${r.totalWeight}%`,
        `Items counted       : ${r.itemCount}`
      ];
      if (Math.abs(r.totalWeight - 100) > 1e-9) {
        lines.push(`Weight note         : Weights sum to ${r.totalWeight}% (${r.remainingWeight >= 0 ? `${r.remainingWeight}% remaining` : `${Math.abs(r.remainingWeight)}% over 100%`})`);
      }
      return lines.join('\n');
    }

    const lines = [
      `Cumulative GPA      : ${r.gpa.toFixed(2)} / 4.00`,
      `Total credits       : ${r.totalCredits}`,
      `Quality points      : ${r.qualityPoints.toFixed(2)}`,
      `Courses counted     : ${r.courseCount}`,
      '',
      'Courses'
    ];
    for (const c of r.courses) {
      lines.push(`${c.name.slice(0, 20).padEnd(20)} | ${String(c.credits).padStart(4)} cr | ${c.grade.padEnd(10)} | ${c.points.toFixed(2)} pts`);
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    LETTER_POINTS,
    pctToGrade,
    calculateGradeGpa,
    formatGradeGpa,
    panelConfig: {
      sample: 'Math, 3, A\nPhysics, 4, B+\nHistory, 3, A-',
      modes: ['Auto', 'Weighted Grade (%)', 'Course GPA (4.0)', 'JSON'],
      code: true,
      placeholder: 'Weighted: 90:30%, 85:70%  — or courses: Math, 3, A (one per line)…',
      limitText: 'Up to 4,096 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatGradeGpa
    }
  };
}));
