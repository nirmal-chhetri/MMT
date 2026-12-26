(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["word-wrap-indent"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const MAX_OUTPUT_CHARS = 1000000;
  const enc = new TextEncoder();

  function assertInput(t) {
    if (typeof t !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(t).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 400,000 byte limit.');
    }
  }

  function assertOutput(s) {
    if (s.length > MAX_OUTPUT_CHARS) {
      throw new Error('Output exceeds the 1,000,000 character limit.');
    }
    return s;
  }
  const normZero = n => { const v = Number(n); return Object.is(v, -0) ? 0 : v; };

function wrapLine(line, width, hanging) {
    const m = /^([ \t]*(?:[-*+]\s+|\d+\.\s+)?)(.*)$/.exec(line);
    const firstPre = m[1], rest = m[2].trim();
    if (!rest) return line;
    const contPre = hanging ? ' '.repeat(firstPre.length) : /^([ \t]*)/.exec(line)[1];
    const words = rest.split(/\s+/);
    const out = [];
    let cur = firstPre + words[0];
    for (let i = 1; i < words.length; i++) {
      if (cur.length + 1 + words[i].length <= width) cur += ' ' + words[i];
      else { out.push(cur); cur = contPre + words[i]; }
    }
    out.push(cur);
    return out.join('\n');
  }
  function run(input, mode = 'Wrap 72 cols (hanging indent)') {
    assertInput(input);
    const width = Number(mode.match(/\d+/)?.[0]) || 72;
    const hanging = mode.includes('hanging');
    return assertOutput(input.replace(/\r\n?/g, '\n').split('\n').map(l => wrapLine(l, width, hanging)).join('\n'));
  }

  return {
    MAX_INPUT_BYTES,
    run,
    panelConfig: {
      sample: "  - Offline microtools stay responsive and private across desktop and mobile browsers without any network calls.",
      modes: ["Wrap 72 cols (hanging indent)","Wrap 80 cols (preserve indent)","Wrap 60 cols (hanging indent)"],
      code: true,
      placeholder: "Paste indented paragraphs or bullet points…",
      limitText: 'Up to 400,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run
    }
  };
}));
