(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['diff'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_LINES_PER_SIDE = 4000;
  const MAX_DP_WORK = 4000000;
  const encoder = new TextEncoder();

  function splitLines(text, sideLabel) {
    if (typeof text !== 'string') throw new TypeError(`${sideLabel} input must be a string.`);
    if (encoder.encode(text).length > MAX_INPUT_BYTES) {
      throw new Error(`${sideLabel} input exceeds the 400,000 byte limit.`);
    }
    if (text === '') return [];
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    if (lines.length > MAX_LINES_PER_SIDE) {
      throw new Error(`${sideLabel} input exceeds the ${MAX_LINES_PER_SIDE.toLocaleString()}-line limit.`);
    }
    return lines;
  }

  function normalizeLine(line, options) {
    let out = line;
    if (options.ignoreWhitespace) out = out.trim().replace(/\s+/g, ' ');
    if (options.ignoreCase) out = out.toLowerCase();
    return out;
  }

  function diffLines(textA, textB, options = {}) {
    const rawA = splitLines(textA, 'Original');
    const rawB = splitLines(textB, 'Modified');

    const normA = rawA.map(l => normalizeLine(l, options));
    const normB = rawB.map(l => normalizeLine(l, options));

    let prefix = 0;
    while (prefix < normA.length && prefix < normB.length && normA[prefix] === normB[prefix]) {
      prefix++;
    }

    let suffix = 0;
    while (
      suffix < normA.length - prefix &&
      suffix < normB.length - prefix &&
      normA[normA.length - 1 - suffix] === normB[normB.length - 1 - suffix]
    ) {
      suffix++;
    }

    const n = normA.length - prefix - suffix;
    const m = normB.length - prefix - suffix;

    if (n * m > MAX_DP_WORK) {
      throw new Error('Too many differing lines to compare at once (work limit exceeded). Compare smaller sections.');
    }

    const hunks = [];
    for (let i = 0; i < prefix; i++) {
      hunks.push({ type: 'equal', lineA: i + 1, lineB: i + 1, text: rawA[i] });
    }

    if (n === 0 && m > 0) {
      for (let j = 0; j < m; j++) {
        hunks.push({ type: 'add', lineA: null, lineB: prefix + j + 1, text: rawB[prefix + j] });
      }
    } else if (m === 0 && n > 0) {
      for (let i = 0; i < n; i++) {
        hunks.push({ type: 'remove', lineA: prefix + i + 1, lineB: null, text: rawA[prefix + i] });
      }
    } else if (n > 0 && m > 0) {
      const cols = m + 1;
      const dp = new Int32Array((n + 1) * cols);

      for (let i = n - 1; i >= 0; i--) {
        const aLine = normA[prefix + i];
        const rowOffset = i * cols;
        const nextRowOffset = (i + 1) * cols;
        for (let j = m - 1; j >= 0; j--) {
          if (aLine === normB[prefix + j]) {
            dp[rowOffset + j] = dp[nextRowOffset + j + 1] + 1;
          } else {
            const down = dp[nextRowOffset + j];
            const right = dp[rowOffset + j + 1];
            dp[rowOffset + j] = down >= right ? down : right;
          }
        }
      }

      let i = 0;
      let j = 0;
      while (i < n && j < m) {
        if (normA[prefix + i] === normB[prefix + j]) {
          hunks.push({ type: 'equal', lineA: prefix + i + 1, lineB: prefix + j + 1, text: rawA[prefix + i] });
          i++;
          j++;
        } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
          hunks.push({ type: 'remove', lineA: prefix + i + 1, lineB: null, text: rawA[prefix + i] });
          i++;
        } else {
          hunks.push({ type: 'add', lineA: null, lineB: prefix + j + 1, text: rawB[prefix + j] });
          j++;
        }
      }
      while (i < n) {
        hunks.push({ type: 'remove', lineA: prefix + i + 1, lineB: null, text: rawA[prefix + i] });
        i++;
      }
      while (j < m) {
        hunks.push({ type: 'add', lineA: null, lineB: prefix + j + 1, text: rawB[prefix + j] });
        j++;
      }
    }

    for (let k = 0; k < suffix; k++) {
      const idxA = rawA.length - suffix + k;
      const idxB = rawB.length - suffix + k;
      hunks.push({ type: 'equal', lineA: idxA + 1, lineB: idxB + 1, text: rawA[idxA] });
    }

    let added = 0;
    let removed = 0;
    let unchanged = 0;
    for (const h of hunks) {
      if (h.type === 'add') added++;
      else if (h.type === 'remove') removed++;
      else unchanged++;
    }

    return {
      hunks,
      summary: { added, removed, unchanged, linesA: rawA.length, linesB: rawB.length }
    };
  }

  function formatUnifiedText(hunks) {
    return hunks
      .map(h => (h.type === 'add' ? '+ ' : h.type === 'remove' ? '- ' : '  ') + h.text)
      .join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    MAX_LINES_PER_SIDE,
    MAX_DP_WORK,
    diffLines,
    formatUnifiedText
  };
}));
