(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["grep-regex-lines"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 250,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function run(input, mode = 'Keep matching lines') {
    assertInput(input);
    const norm = input.replace(/\r\n?/g, '\n');
    const sep = norm.indexOf('\n---\n');
    if (sep === -1) throw new Error('Put regex pattern on line 1, then "---", then text below.');
    const pat = norm.slice(0, sep).trim();
    if (!pat) throw new Error('Enter a non-empty regex pattern on line 1.');
    if (pat.length > 200) throw new Error('Pattern exceeds 200 characters.');
    if (/\([^)]*[+*][^)]*\)[+*]/.test(pat)) throw new Error('Nested quantifiers are blocked to prevent slow backtracking.');
    let re;
    try { re = new RegExp(pat, 'i'); } catch (e) { throw new Error('Invalid regex: ' + e.message); }
    const lines = norm.slice(sep + 5).split('\n');
    const inv = mode.includes('-v');
    const num = mode.includes('-n');
    const out = [];
    lines.forEach((l, i) => {
      const hit = re.test(l);
      if (inv ? !hit : hit) out.push(num ? (i + 1) + ':' + l : l);
    });
    return out.length ? out.join('\n') : 'No matching lines.';
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "^(?:WARN|ERROR)\\b\n---\nINFO boot\nWARN cache miss\nERROR timeout\nINFO ready",
      modes: ["Keep matching lines","Exclude matching lines (-v)","Matching lines with line numbers (-n)"],
      code: true,
      placeholder: "Line 1: regex pattern, Line 2: ---, Lines below: text…",
      limitText: 'Up to 250,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
